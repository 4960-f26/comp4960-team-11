import argparse
import asyncio
from collections.abc import Iterable
from datetime import date, datetime
from pathlib import Path

import psycopg
from openpyxl import load_workbook

from backend.database import (
    REFERRAL_COLUMNS,
    get_database_url,
    initialize_database,
    referral_values,
)
from backend.models import ReferralCreate

SHEET_NAME = "Referral Intake"
EXPECTED_HEADERS = [
    "Referral ID",
    "Received At",
    "Site",
    "Source Channel",
    "Patient ID",
    "Payer",
    "Plan",
    "Service Line",
    "Urgency",
    "Referring Provider ID",
    "Referral/Order Present at Intake",
    "Clinical Notes Complete at Intake",
    "Member ID Present at Intake",
    "Authorization Required",
    "Authorization Status",
    "Missing Information at Intake",
    "Suspected Duplicate at Intake",
    "Any Intake Issue at Intake",
    "Initial Issue Category",
    "Workflow Status",
    "Assigned Coordinator",
    "Last Follow-up Date",
    "Days Open",
    "Next Action",
    "Ready Date",
    "Days to Ready",
    "Possible Match Referral ID",
]

UPSERT_SQL = f"""
    INSERT INTO referral_intake ({REFERRAL_COLUMNS})
    VALUES ({", ".join(["%s"] * 27)})
    ON CONFLICT (referral_id) DO UPDATE SET
        received_at = EXCLUDED.received_at,
        site = EXCLUDED.site,
        source_channel = EXCLUDED.source_channel,
        patient_id = EXCLUDED.patient_id,
        payer = EXCLUDED.payer,
        plan = EXCLUDED.plan,
        service_line = EXCLUDED.service_line,
        urgency = EXCLUDED.urgency,
        referring_provider_id = EXCLUDED.referring_provider_id,
        referral_order_present_at_intake =
            EXCLUDED.referral_order_present_at_intake,
        clinical_notes_complete_at_intake =
            EXCLUDED.clinical_notes_complete_at_intake,
        member_id_present_at_intake = EXCLUDED.member_id_present_at_intake,
        authorization_required = EXCLUDED.authorization_required,
        authorization_status = EXCLUDED.authorization_status,
        missing_information_at_intake = EXCLUDED.missing_information_at_intake,
        suspected_duplicate_at_intake =
            EXCLUDED.suspected_duplicate_at_intake,
        any_intake_issue_at_intake = EXCLUDED.any_intake_issue_at_intake,
        initial_issue_category = EXCLUDED.initial_issue_category,
        workflow_status = EXCLUDED.workflow_status,
        assigned_coordinator = EXCLUDED.assigned_coordinator,
        last_follow_up_date = EXCLUDED.last_follow_up_date,
        days_open = EXCLUDED.days_open,
        next_action = EXCLUDED.next_action,
        ready_date = EXCLUDED.ready_date,
        days_to_ready = EXCLUDED.days_to_ready,
        possible_match_referral_id = EXCLUDED.possible_match_referral_id
"""


def yes_no(value: object, field_name: str) -> bool:
    if value == "Yes":
        return True
    if value == "No":
        return False
    raise ValueError(f"{field_name} must contain Yes or No, got {value!r}")


def optional_text(value: object) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    return text or None


def optional_date(value: object, field_name: str) -> date | None:
    if value is None or value == "":
        return None
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    raise ValueError(f"{field_name} must contain a date, got {value!r}")


def row_to_referral(row: dict[str, object]) -> ReferralCreate:
    received_at = row["Received At"]
    if not isinstance(received_at, datetime):
        raise TypeError(f"Received At must contain a date and time, got {received_at!r}")

    return ReferralCreate(
        referral_id=str(row["Referral ID"]),
        received_at=received_at,
        site=str(row["Site"]),
        source_channel=str(row["Source Channel"]),
        patient_id=str(row["Patient ID"]),
        payer=str(row["Payer"]),
        plan=str(row["Plan"]),
        service_line=str(row["Service Line"]),
        urgency=str(row["Urgency"]),
        referring_provider_id=str(row["Referring Provider ID"]),
        referral_order_present_at_intake=yes_no(
            row["Referral/Order Present at Intake"],
            "Referral/Order Present at Intake",
        ),
        clinical_notes_complete_at_intake=yes_no(
            row["Clinical Notes Complete at Intake"],
            "Clinical Notes Complete at Intake",
        ),
        member_id_present_at_intake=yes_no(
            row["Member ID Present at Intake"],
            "Member ID Present at Intake",
        ),
        authorization_required=yes_no(
            row["Authorization Required"], "Authorization Required"
        ),
        authorization_status=str(row["Authorization Status"]),
        missing_information_at_intake=yes_no(
            row["Missing Information at Intake"],
            "Missing Information at Intake",
        ),
        suspected_duplicate_at_intake=yes_no(
            row["Suspected Duplicate at Intake"],
            "Suspected Duplicate at Intake",
        ),
        any_intake_issue_at_intake=yes_no(
            row["Any Intake Issue at Intake"],
            "Any Intake Issue at Intake",
        ),
        initial_issue_category=str(row["Initial Issue Category"]),
        workflow_status=str(row["Workflow Status"]),
        assigned_coordinator=optional_text(row["Assigned Coordinator"]),
        last_follow_up_date=optional_date(
            row["Last Follow-up Date"], "Last Follow-up Date"
        ),
        days_open=int(row["Days Open"]),
        next_action=optional_text(row["Next Action"]),
        ready_date=optional_date(row["Ready Date"], "Ready Date"),
        days_to_ready=(
            None if row["Days to Ready"] in (None, "") else int(row["Days to Ready"])
        ),
        possible_match_referral_id=optional_text(
            row["Possible Match Referral ID"]
        ),
    )


def load_referrals(workbook_path: Path) -> list[ReferralCreate]:
    workbook = load_workbook(workbook_path, read_only=True, data_only=True)
    if SHEET_NAME not in workbook.sheetnames:
        raise ValueError(f"Workbook does not contain a {SHEET_NAME!r} sheet")

    worksheet = workbook[SHEET_NAME]
    rows = worksheet.iter_rows(min_row=4, max_col=len(EXPECTED_HEADERS), values_only=True)
    headers = [str(value) if value is not None else "" for value in next(rows)]
    if headers != EXPECTED_HEADERS:
        raise ValueError("Referral Intake headers do not match the expected 27 columns")

    referrals: list[ReferralCreate] = []
    for spreadsheet_row, values in enumerate(rows, start=5):
        if all(value in (None, "") for value in values):
            continue
        row = dict(zip(headers, values, strict=True))
        try:
            referrals.append(row_to_referral(row))
        except (TypeError, ValueError) as error:
            raise ValueError(f"Invalid Referral Intake row {spreadsheet_row}: {error}") from error
    workbook.close()
    return referrals


async def sync_referrals(referrals: Iterable[ReferralCreate]) -> tuple[int, int]:
    referral_list = list(referrals)
    await initialize_database()
    async with await psycopg.AsyncConnection.connect(get_database_url()) as connection:
        cursor = await connection.execute(
            "SELECT referral_id FROM referral_intake"
        )
        existing_ids = {row[0] for row in await cursor.fetchall()}
        await cursor.executemany(
            UPSERT_SQL,
            [referral_values(referral) for referral in referral_list],
        )

    inserted = sum(
        referral.referral_id not in existing_ids for referral in referral_list
    )
    return inserted, len(referral_list) - inserted


async def run(workbook_path: Path, *, dry_run: bool) -> None:
    referrals = load_referrals(workbook_path)
    if dry_run:
        print(f"Validated {len(referrals)} referrals; database unchanged.")
        return

    inserted, updated = await sync_referrals(referrals)
    print(
        f"Synchronized {len(referrals)} referrals "
        f"({inserted} inserted, {updated} updated)."
    )


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Synchronize the synthetic Referral Intake worksheet to PostgreSQL."
    )
    parser.add_argument("workbook", type=Path)
    parser.add_argument("--dry-run", action="store_true")
    arguments = parser.parse_args()
    asyncio.run(run(arguments.workbook, dry_run=arguments.dry_run))


if __name__ == "__main__":
    main()
