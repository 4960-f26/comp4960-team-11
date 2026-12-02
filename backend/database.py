import os
from collections.abc import AsyncIterator
from typing import Protocol
from uuid import UUID

import psycopg
from psycopg.rows import dict_row

from backend.duplicate_referrals import referrals_match
from backend.models import Referral, ReferralCreate, StatusHistoryEntry, WorkflowStatus

DEFAULT_DATABASE_URL = (
    "postgresql://communitycare:communitycare@localhost:5432/communitycare"
)

REFERRAL_COLUMNS = """
    referral_id,
    received_at,
    site,
    source_channel,
    patient_id,
    payer,
    plan,
    service_line,
    urgency,
    referring_provider_id,
    referral_order_present_at_intake,
    clinical_notes_complete_at_intake,
    member_id_present_at_intake,
    authorization_required,
    authorization_status,
    missing_information_at_intake,
    suspected_duplicate_at_intake,
    any_intake_issue_at_intake,
    initial_issue_category,
    workflow_status,
    assigned_coordinator,
    last_follow_up_date,
    days_open,
    next_action,
    ready_date,
    days_to_ready,
    possible_match_referral_id
"""


def referral_values(referral: ReferralCreate) -> tuple[object, ...]:
    return (
        referral.referral_id,
        referral.received_at,
        referral.site,
        referral.source_channel,
        referral.patient_id,
        referral.payer,
        referral.plan,
        referral.service_line,
        referral.urgency,
        referral.referring_provider_id,
        referral.referral_order_present_at_intake,
        referral.clinical_notes_complete_at_intake,
        referral.member_id_present_at_intake,
        referral.authorization_required,
        referral.authorization_status,
        referral.missing_information_at_intake,
        referral.suspected_duplicate_at_intake,
        referral.any_intake_issue_at_intake,
        referral.initial_issue_category,
        referral.workflow_status,
        referral.assigned_coordinator,
        referral.last_follow_up_date,
        referral.days_open,
        referral.next_action,
        referral.ready_date,
        referral.days_to_ready,
        referral.possible_match_referral_id,
    )


class ReferralRepository(Protocol):
    async def create(self, referral: ReferralCreate) -> Referral: ...

    async def find_duplicate(self, referral: ReferralCreate) -> Referral | None: ...

    async def get_by_id(self, referral_id: str) -> Referral | None: ...

    async def list_all(self) -> list[Referral]: ...

    async def update(
        self,
        referral_id: str,
        referral: ReferralCreate,
        *,
        actor_id: UUID | None = None,
    ) -> Referral: ...

    async def update_status(
        self, referral_id: str, status: WorkflowStatus, *, actor_id: UUID
    ) -> Referral: ...

    async def list_history(self, referral_id: str) -> list[StatusHistoryEntry]: ...


class ReferralNotFoundError(Exception):
    """Raised when a referral cannot be found for an update."""


class ReferralPersistenceError(Exception):
    """Raised when PostgreSQL cannot read or save a referral."""


class ReferralAlreadyExistsError(ReferralPersistenceError):
    """Raised when a referral ID is inserted more than once."""


class PostgresReferralRepository:
    def __init__(self, connection: psycopg.AsyncConnection) -> None:
        self.connection = connection

    async def create(self, referral: ReferralCreate) -> Referral:
        try:
            cursor = await self.connection.execute(
                f"""
                INSERT INTO referral_intake ({REFERRAL_COLUMNS})
                VALUES ({", ".join(["%s"] * 27)})
                RETURNING {REFERRAL_COLUMNS}
                """,
                referral_values(referral),
            )
            row = await cursor.fetchone()
            await self.connection.commit()
        except psycopg.errors.UniqueViolation as error:
            await self.connection.rollback()
            raise ReferralAlreadyExistsError(referral.referral_id) from error
        except psycopg.Error as error:
            await self.connection.rollback()
            raise ReferralPersistenceError(referral.referral_id) from error

        if row is None:
            raise ReferralPersistenceError(
                "PostgreSQL did not return the created referral"
            )

        return Referral.model_validate(row)

    async def find_duplicate(self, referral: ReferralCreate) -> Referral | None:
        try:
            cursor = await self.connection.execute(
                f"""
                SELECT {REFERRAL_COLUMNS}
                FROM referral_intake
                WHERE patient_id = %s AND referral_id <> %s
                ORDER BY received_at DESC, referral_id DESC
                """,
                (referral.patient_id, referral.referral_id),
            )
            rows = await cursor.fetchall()
        except psycopg.Error as error:
            raise ReferralPersistenceError(referral.referral_id) from error
        for row in rows:
            existing = Referral.model_validate(row)
            if referrals_match(referral, existing):
                return existing
        return None

    async def get_by_id(self, referral_id: str) -> Referral | None:
        try:
            cursor = await self.connection.execute(
                f"""
                SELECT {REFERRAL_COLUMNS}
                FROM referral_intake
                WHERE referral_id = %s
                """,
                (referral_id,),
            )
            row = await cursor.fetchone()
        except psycopg.Error as error:
            raise ReferralPersistenceError(referral_id) from error
        return Referral.model_validate(row) if row is not None else None

    async def list_all(self) -> list[Referral]:
        cursor = await self.connection.execute(
            f"""
            SELECT {REFERRAL_COLUMNS}
            FROM referral_intake
            ORDER BY received_at DESC, referral_id DESC
            """
        )
        rows = await cursor.fetchall()
        return [Referral.model_validate(row) for row in rows]

    async def update(
        self,
        referral_id: str,
        referral: ReferralCreate,
        *,
        actor_id: UUID | None = None,
    ) -> Referral:
        old_status = (
            await self.lock_status(referral_id) if actor_id is not None else None
        )
        cursor = await self.connection.execute(
            """
            UPDATE referral_intake
            SET
                received_at = %s,
                site = %s,
                source_channel = %s,
                patient_id = %s,
                payer = %s,
                plan = %s,
                service_line = %s,
                urgency = %s,
                referring_provider_id = %s,
                referral_order_present_at_intake = %s,
                clinical_notes_complete_at_intake = %s,
                member_id_present_at_intake = %s,
                authorization_required = %s,
                authorization_status = %s,
                missing_information_at_intake = %s,
                suspected_duplicate_at_intake = %s,
                any_intake_issue_at_intake = %s,
                initial_issue_category = %s,
                workflow_status = %s,
                assigned_coordinator = %s,
                last_follow_up_date = %s,
                days_open = %s,
                next_action = %s,
                ready_date = %s,
                days_to_ready = %s,
                possible_match_referral_id = %s
            WHERE referral_id = %s
            RETURNING
                referral_id,
                received_at,
                site,
                source_channel,
                patient_id,
                payer,
                plan,
                service_line,
                urgency,
                referring_provider_id,
                referral_order_present_at_intake,
                clinical_notes_complete_at_intake,
                member_id_present_at_intake,
                authorization_required,
                authorization_status,
                missing_information_at_intake,
                suspected_duplicate_at_intake,
                any_intake_issue_at_intake,
                initial_issue_category,
                workflow_status,
                assigned_coordinator,
                last_follow_up_date,
                days_open,
                next_action,
                ready_date,
                days_to_ready,
                possible_match_referral_id
            """,
            referral_values(referral)[1:] + (referral_id,),
        )
        row = await cursor.fetchone()
        if row is None:
            await self.connection.rollback()
            raise ReferralNotFoundError(referral_id)

        updated = Referral.model_validate(row)
        if actor_id is not None and old_status is not None:
            await self.record_status_change(
                referral_id, actor_id, old_status, updated.workflow_status
            )
        await self.connection.commit()
        return updated

    async def lock_status(self, referral_id: str) -> WorkflowStatus:
        cursor = await self.connection.execute(
            "SELECT workflow_status FROM referral_intake WHERE referral_id = %s FOR UPDATE",
            (referral_id,),
        )
        row = await cursor.fetchone()
        if row is None:
            raise ReferralNotFoundError(referral_id)
        return WorkflowStatus(row["workflow_status"])

    async def record_status_change(
        self,
        referral_id: str,
        actor_id: UUID,
        old_status: WorkflowStatus,
        new_status: WorkflowStatus,
    ) -> None:
        if old_status != new_status:
            await self.connection.execute(
                """
                INSERT INTO referral_status_history (referral_id, actor_user_id, old_status, new_status)
                VALUES (%s, %s, %s, %s)
                """,
                (referral_id, actor_id, old_status, new_status),
            )

    async def update_status(
        self, referral_id: str, status: WorkflowStatus, *, actor_id: UUID
    ) -> Referral:
        old_status = await self.lock_status(referral_id)
        cursor = await self.connection.execute(
            f"""
            UPDATE referral_intake SET workflow_status = %s WHERE referral_id = %s
            RETURNING {REFERRAL_COLUMNS}
            """,
            (status, referral_id),
        )
        updated = Referral.model_validate(await cursor.fetchone())
        await self.record_status_change(
            referral_id, actor_id, old_status, updated.workflow_status
        )
        await self.connection.commit()
        return updated

    async def list_history(self, referral_id: str) -> list[StatusHistoryEntry]:
        if await self.get_by_id(referral_id) is None:
            raise ReferralNotFoundError(referral_id)
        cursor = await self.connection.execute(
            """
            SELECT audit_entry_id, actor_user_id, old_status, new_status, occurred_at
            FROM referral_status_history WHERE referral_id = %s
            ORDER BY occurred_at, audit_entry_id
            """,
            (referral_id,),
        )
        return [
            StatusHistoryEntry.model_validate(row) for row in await cursor.fetchall()
        ]


def get_database_url() -> str:
    return os.getenv("DATABASE_URL", DEFAULT_DATABASE_URL)


async def initialize_database() -> None:
    from backend.access_control import initialize_access_control

    async with await psycopg.AsyncConnection.connect(get_database_url()) as connection:
        await connection.execute(
            """
            CREATE TABLE IF NOT EXISTS referral_intake (
                referral_id VARCHAR(30) PRIMARY KEY,
                received_at TIMESTAMPTZ NOT NULL,
                site VARCHAR(80) NOT NULL,
                source_channel VARCHAR(80) NOT NULL,
                patient_id VARCHAR(40) NOT NULL,
                payer VARCHAR(100) NOT NULL,
                plan VARCHAR(100) NOT NULL,
                service_line VARCHAR(100) NOT NULL,
                urgency VARCHAR(20) NOT NULL
                    CHECK (urgency IN ('Routine', 'Urgent')),
                referring_provider_id VARCHAR(40) NOT NULL,
                referral_order_present_at_intake BOOLEAN NOT NULL,
                clinical_notes_complete_at_intake BOOLEAN NOT NULL,
                member_id_present_at_intake BOOLEAN NOT NULL,
                authorization_required BOOLEAN NOT NULL,
                authorization_status VARCHAR(40) NOT NULL,
                missing_information_at_intake BOOLEAN NOT NULL,
                suspected_duplicate_at_intake BOOLEAN NOT NULL,
                any_intake_issue_at_intake BOOLEAN NOT NULL,
                initial_issue_category VARCHAR(100) NOT NULL,
                workflow_status VARCHAR(40) NOT NULL CHECK (workflow_status IN (
                    'Received',
                    'Awaiting Authorization',
                    'Closed Complete',
                    'Duplicate Review',
                    'Needs Information',
                    'Ready to Schedule',
                    'Scheduled'
                )),
                assigned_coordinator VARCHAR(100),
                last_follow_up_date DATE,
                days_open INTEGER NOT NULL CHECK (days_open >= 0),
                next_action VARCHAR(500),
                ready_date DATE,
                days_to_ready INTEGER CHECK (
                    days_to_ready IS NULL OR days_to_ready >= 0
                ),
                possible_match_referral_id VARCHAR(30)
            )
            """
        )
        await connection.execute(
            """
            CREATE INDEX IF NOT EXISTS referral_intake_patient_id_index
            ON referral_intake (patient_id)
            """
        )
        await connection.execute(
            """
            CREATE INDEX IF NOT EXISTS referral_intake_status_index
            ON referral_intake (workflow_status, received_at DESC)
            """
        )

        await initialize_access_control(connection)


async def get_referral_repository() -> AsyncIterator[ReferralRepository]:
    async with await psycopg.AsyncConnection.connect(
        get_database_url(), row_factory=dict_row
    ) as connection:
        yield PostgresReferralRepository(connection)
