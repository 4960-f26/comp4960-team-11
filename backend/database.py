import os
from collections.abc import AsyncIterator
from typing import Protocol

import psycopg
from psycopg.rows import dict_row

from backend.models import Referral, ReferralCreate

DEFAULT_DATABASE_URL = (
    "postgresql://communitycare:communitycare@localhost:5432/communitycare"
)


class ReferralRepository(Protocol):
    async def create(self, referral: ReferralCreate) -> Referral: ...


class PostgresReferralRepository:
    def __init__(self, connection: psycopg.AsyncConnection) -> None:
        self.connection = connection

    async def create(self, referral: ReferralCreate) -> Referral:
        cursor = await self.connection.execute(
            """
            INSERT INTO referrals (
                patient_id,
                patient_name,
                referring_provider,
                requested_specialist,
                reason,
                urgency,
                supporting_details
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            RETURNING
                'REF-' || LPAD(id::text, 6, '0') AS referral_id,
                patient_id,
                patient_name,
                referring_provider,
                requested_specialist,
                reason,
                urgency,
                supporting_details,
                workflow_status,
                received_at
            """,
            (
                referral.patient_id,
                referral.patient_name,
                referral.referring_provider,
                referral.requested_specialist,
                referral.reason,
                referral.urgency,
                referral.supporting_details,
            ),
        )
        row = await cursor.fetchone()
        await self.connection.commit()

        if row is None:
            raise RuntimeError("PostgreSQL did not return the created referral")

        return Referral.model_validate(row)


def get_database_url() -> str:
    return os.getenv("DATABASE_URL", DEFAULT_DATABASE_URL)


async def initialize_database() -> None:
    async with await psycopg.AsyncConnection.connect(get_database_url()) as connection:
        await connection.execute(
            """
            CREATE TABLE IF NOT EXISTS referrals (
                id BIGSERIAL PRIMARY KEY,
                patient_id VARCHAR(40) NOT NULL,
                patient_name VARCHAR(150) NOT NULL,
                referring_provider VARCHAR(150) NOT NULL,
                requested_specialist VARCHAR(150) NOT NULL,
                reason VARCHAR(2000) NOT NULL,
                urgency VARCHAR(20) NOT NULL
                    CHECK (urgency IN ('Routine', 'Urgent')),
                supporting_details VARCHAR(5000),
                workflow_status VARCHAR(40) NOT NULL DEFAULT 'Received'
                    CHECK (workflow_status IN (
                        'Received',
                        'Needs Information',
                        'Ready for Review',
                        'Assigned',
                        'Scheduled',
                        'Completed',
                        'Cancelled'
                    )),
                received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
            """
        )
        await connection.execute(
            """
            ALTER TABLE referrals
            ADD COLUMN IF NOT EXISTS patient_name VARCHAR(150)
            """
        )
        await connection.execute(
            """
            UPDATE referrals
            SET patient_name = patient_id
            WHERE patient_name IS NULL
            """
        )
        await connection.execute(
            """
            ALTER TABLE referrals
            ALTER COLUMN patient_name SET NOT NULL
            """
        )
        await connection.execute(
            """
            CREATE INDEX IF NOT EXISTS referrals_patient_id_index
            ON referrals (patient_id)
            """
        )


async def get_referral_repository() -> AsyncIterator[ReferralRepository]:
    async with await psycopg.AsyncConnection.connect(
        get_database_url(), row_factory=dict_row
    ) as connection:
        yield PostgresReferralRepository(connection)
