from datetime import UTC, datetime, timedelta
from unittest.mock import AsyncMock, MagicMock
from uuid import UUID

import pytest
from httpx2 import ASGITransport, AsyncClient

from backend.access_control import COOKIE_NAME, hash_password, token_digest
from backend.main import create_app

pytestmark = pytest.mark.anyio


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.fixture(autouse=True)
def hash_in_test_thread(monkeypatch: pytest.MonkeyPatch) -> None:
    async def derive_password(function, *args):
        return function(*args)

    monkeypatch.setattr("backend.access_control.asyncio.to_thread", derive_password)


async def test_sign_in_issues_a_revocable_cookie(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    password = "example-staff-password"
    user = {
        "user_id": UUID(int=1),
        "username": "viewer",
        "full_name": "Test Viewer",
        "role": "viewer",
    }
    connection = MagicMock()
    connection.__aenter__.return_value = connection
    cursor = AsyncMock()
    cursor.fetchone.side_effect = [
        {**user, "password_hash": hash_password(password), "is_active": True},
        {**user, "expires_at": datetime.now(UTC) + timedelta(hours=8)},
    ]
    connection.execute = AsyncMock(return_value=cursor)
    monkeypatch.setattr(
        "backend.access_control.psycopg.AsyncConnection.connect",
        AsyncMock(return_value=connection),
    )
    monkeypatch.setenv("SESSION_COOKIE_SECURE", "true")
    app = create_app(initialize_schema=False)

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="https://test"
    ) as client:
        signed_in = await client.post(
            "/api/auth/sign-in", json={"username": "viewer", "password": password}
        )
        assert signed_in.status_code == 200
        assert signed_in.json()["role"] == "viewer"
        assert "password_hash" not in signed_in.json()
        assert signed_in.headers["cache-control"] == "no-store"
        cookie = signed_in.headers["set-cookie"].lower()
        assert "httponly" in cookie and "secure" in cookie and "samesite=lax" in cookie
        token = client.cookies[COOKIE_NAME]
        digest = token_digest(token)
        assert connection.execute.await_args.args[1][0] == digest

        session = await client.get("/api/auth/session")
        assert session.status_code == 200
        assert session.json()["user_id"] == str(user["user_id"])
        assert connection.execute.await_args.args[1] == (digest,)

        assert (await client.delete("/api/auth/session")).status_code == 204
        assert connection.execute.await_args.args[1] == (digest,)
        assert COOKIE_NAME not in client.cookies
        assert (await client.get("/api/auth/session")).status_code == 401


async def test_sign_in_rejects_inactive_account(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    password = "example-staff-password"
    connection = MagicMock()
    connection.__aenter__.return_value = connection
    cursor = AsyncMock()
    cursor.fetchone.return_value = {
        "is_active": False,
        "password_hash": hash_password(password),
    }
    connection.execute = AsyncMock(return_value=cursor)
    monkeypatch.setattr(
        "backend.access_control.psycopg.AsyncConnection.connect",
        AsyncMock(return_value=connection),
    )
    app = create_app(initialize_schema=False)
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="https://test"
    ) as client:
        response = await client.post(
            "/api/auth/sign-in", json={"username": "viewer", "password": password}
        )
    assert response.status_code == 401
    assert "set-cookie" not in response.headers
    assert connection.execute.await_count == 1
