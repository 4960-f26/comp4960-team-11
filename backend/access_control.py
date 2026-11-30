import asyncio
import hashlib
import hmac
import os
import secrets
from datetime import UTC, datetime, timedelta
from enum import StrEnum
from typing import Annotated
from uuid import UUID

import psycopg
from fastapi import APIRouter, Cookie, Depends, HTTPException, Response
from psycopg.rows import dict_row
from pydantic import BaseModel, Field, SecretStr

from backend.database import get_database_url


class Role(StrEnum):
    VIEWER = "viewer"
    FRONT_DESK = "front_desk"
    CLINICIAN = "clinician"
    COORDINATOR = "coordinator"
    MANAGER = "manager"
    COMPLIANCE = "compliance"
    ADMIN = "admin"


class StaffUser(BaseModel):
    user_id: UUID
    username: str
    full_name: str
    role: Role


class StaffSession(StaffUser):
    expires_at: datetime


class SignIn(BaseModel):
    username: str = Field(min_length=1, max_length=100)
    password: SecretStr = Field(min_length=1, max_length=1024)


class RoleAssignment(BaseModel):
    role: Role


class AssignedRole(BaseModel):
    user_id: UUID
    role: Role
    updated_at: datetime


COOKIE_NAME = "communitycare_session"
SESSION_LIFETIME = timedelta(hours=8)
STAFF_COLUMNS = "user_id, username, full_name, role"
router = APIRouter(prefix="/api/auth")


def hash_password(password: str, salt: str | None = None) -> str:
    salt = salt or secrets.token_hex(16)
    digest = hashlib.scrypt(
        password.encode(),
        salt=bytes.fromhex(salt),
        n=2**15,
        r=8,
        p=1,
        maxmem=64 * 1024 * 1024,
    )
    return f"{salt}:{digest.hex()}"


def token_digest(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


async def initialize_access_control(connection: psycopg.AsyncConnection) -> None:
    roles = ", ".join(f"'{role.value}'" for role in Role)
    await connection.execute(f"""
        CREATE TABLE IF NOT EXISTS staff_users (
            user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            username VARCHAR(100) UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            full_name VARCHAR(150) NOT NULL,
            role TEXT NOT NULL CHECK (role IN ({roles})),
            is_active BOOLEAN NOT NULL DEFAULT TRUE,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    """)
    await connection.execute("""
        CREATE TABLE IF NOT EXISTS staff_sessions (
            token_hash TEXT PRIMARY KEY,
            user_id UUID NOT NULL REFERENCES staff_users (user_id) ON DELETE CASCADE,
            expires_at TIMESTAMPTZ NOT NULL
        )
    """)
    await connection.execute("""
        CREATE INDEX IF NOT EXISTS staff_sessions_user_id_index ON staff_sessions (user_id)
    """)
    await connection.execute("""
        CREATE TABLE IF NOT EXISTS referral_status_history (
            audit_entry_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            referral_id VARCHAR(30) NOT NULL REFERENCES referral_intake (referral_id),
            actor_user_id UUID NOT NULL REFERENCES staff_users (user_id),
            old_status VARCHAR(40) NOT NULL,
            new_status VARCHAR(40) NOT NULL,
            occurred_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
        )
    """)
    await connection.execute("""
        CREATE INDEX IF NOT EXISTS referral_status_history_referral_index
        ON referral_status_history (referral_id, occurred_at)
    """)


SessionCookie = Annotated[str | None, Cookie(alias=COOKIE_NAME)]


async def current_user(session: SessionCookie = None) -> StaffSession:
    if session and len(session) == 43:
        async with await psycopg.AsyncConnection.connect(
            get_database_url(), row_factory=dict_row
        ) as connection:
            cursor = await connection.execute(
                """
                SELECT staff_users.user_id, username, full_name, role, expires_at
                FROM staff_sessions JOIN staff_users USING (user_id)
                WHERE is_active AND token_hash = %s AND expires_at > now()
                """,
                (token_digest(session),),
            )
            if row := await cursor.fetchone():
                return StaffSession.model_validate(row)
    raise HTTPException(401, "Sign in to continue.")


SignedInUser = Annotated[StaffSession, Depends(current_user)]


def require_roles(*roles: Role):
    async def authorize(user: SignedInUser) -> StaffUser:
        if user.role != Role.ADMIN and user.role not in roles:
            raise HTTPException(403, "Your role does not allow this action.")
        return user

    return authorize


@router.post("/sign-in")
async def sign_in(credentials: SignIn, response: Response) -> StaffSession:
    async with await psycopg.AsyncConnection.connect(
        get_database_url(), row_factory=dict_row
    ) as connection:
        cursor = await connection.execute(
            f"""
            SELECT {STAFF_COLUMNS}, password_hash, is_active
            FROM staff_users WHERE username = %s FOR SHARE
            """,
            (credentials.username.strip(),),
        )
        row = await cursor.fetchone()
        stored = row["password_hash"] if row else "0" * 32 + ":" + "0" * 128
        actual = await asyncio.to_thread(
            hash_password, credentials.password.get_secret_value(), stored.split(":")[0]
        )
        if not hmac.compare_digest(actual, stored) or not row or not row["is_active"]:
            raise HTTPException(401, "Invalid username or password.")
        token = secrets.token_urlsafe(32)
        expires_at = datetime.now(UTC) + SESSION_LIFETIME
        await connection.execute("DELETE FROM staff_sessions WHERE expires_at <= now()")
        await connection.execute(
            "INSERT INTO staff_sessions (token_hash, user_id, expires_at) VALUES (%s, %s, %s)",
            (token_digest(token), row["user_id"], expires_at),
        )
    response.set_cookie(
        COOKIE_NAME,
        token,
        max_age=int(SESSION_LIFETIME.total_seconds()),
        httponly=True,
        secure=os.getenv("SESSION_COOKIE_SECURE", "true").lower() != "false",
        samesite="lax",
        path="/api",
    )
    return StaffSession.model_validate({**row, "expires_at": expires_at})


@router.get("/session")
async def session_details(user: SignedInUser) -> StaffSession:
    return user


@router.delete("/session", status_code=204)
async def sign_out(response: Response, session: SessionCookie = None) -> None:
    if session and len(session) == 43:
        async with await psycopg.AsyncConnection.connect(
            get_database_url()
        ) as connection:
            await connection.execute(
                "DELETE FROM staff_sessions WHERE token_hash = %s",
                (token_digest(session),),
            )
    response.delete_cookie(COOKIE_NAME, path="/api")


@router.put("/users/{user_id}/role")
async def assign_role(
    user_id: UUID,
    assignment: RoleAssignment,
    _: Annotated[StaffUser, Depends(require_roles(Role.ADMIN))],
) -> AssignedRole:
    async with await psycopg.AsyncConnection.connect(
        get_database_url(), row_factory=dict_row
    ) as connection:
        cursor = await connection.execute(
            """
            UPDATE staff_users SET role = %s, updated_at = now()
            WHERE user_id = %s RETURNING user_id, role, updated_at
            """,
            (assignment.role, user_id),
        )
        row = await cursor.fetchone()
        if row is None:
            raise HTTPException(404, "Staff user was not found.")
        await connection.execute(
            "DELETE FROM staff_sessions WHERE user_id = %s", (user_id,)
        )
    return AssignedRole.model_validate(row)
