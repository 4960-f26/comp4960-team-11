from datetime import date, datetime

from openpyxl import Workbook

from backend.import_referrals import EXPECTED_HEADERS, load_referrals


def test_load_referrals_maps_all_worksheet_columns(tmp_path) -> None:
    workbook = Workbook()
    worksheet = workbook.active
    worksheet.title = "Referral Intake"
    worksheet.append(["Synthetic referral intake"])
    worksheet.append(["All records are fabricated"])
    worksheet.append(["Do not enter real patient information"])
    worksheet.append(EXPECTED_HEADERS)
    worksheet.append(
        [
            "CC-2026-0001",
            datetime(2026, 8, 4, 12, 0),  # noqa: DTZ001 - Excel stores naive dates.
            "Central",
            "Fax",
            "SYN-P0001",
            "Northstar Health",
            "Select HMO",
            "Gastroenterology",
            "Urgent",
            "SYN-RP-001",
            "Yes",
            "Yes",
            "Yes",
            "Yes",
            "Pending",
            "No",
            "No",
            "No",
            "No issue",
            "Awaiting Authorization",
            "Coordinator B",
            date(2026, 8, 4),
            29,
            "Check payer portal",
            None,
            None,
            None,
        ]
    )
    workbook_path = tmp_path / "referrals.xlsx"
    workbook.save(workbook_path)

    referrals = load_referrals(workbook_path)

    assert len(referrals) == 1
    referral = referrals[0]
    assert referral.referral_id == "CC-2026-0001"
    assert referral.patient_id == "SYN-P0001"
    assert referral.referring_provider_id == "SYN-RP-001"
    assert referral.authorization_required is True
    assert referral.workflow_status == "Awaiting Authorization"
    assert referral.last_follow_up_date == date(2026, 8, 4)
    assert referral.ready_date is None
