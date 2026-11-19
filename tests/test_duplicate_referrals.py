from copy import deepcopy

import pytest

from backend.duplicate_referrals import referrals_match
from backend.models import ReferralCreate
from tests.test_referrals_api import referral_payload


def referral(referral_id: str = "CC-2026-0001") -> ReferralCreate:
    return ReferralCreate.model_validate(referral_payload(referral_id))


def test_referrals_with_matching_critical_fields_are_duplicates() -> None:
    candidate_payload = referral_payload("CC-2026-0002")
    candidate_payload["received_at"] = "2026-08-05T09:00:00Z"

    assert referrals_match(
        ReferralCreate.model_validate(candidate_payload),
        referral(),
    )


@pytest.mark.parametrize(
    ("field", "different_value"),
    [
        ("patient_id", "SYN-P0099"),
        ("payer", "Different Payer"),
        ("plan", "Different Plan"),
        ("service_line", "Cardiology"),
        ("urgency", "Routine"),
        ("referring_provider_id", "SYN-RP-099"),
    ],
)
def test_difference_in_any_critical_field_is_not_an_exact_match(
    field: str,
    different_value: object,
) -> None:
    candidate_payload = deepcopy(referral_payload("CC-2026-0002"))
    candidate_payload[field] = different_value

    assert not referrals_match(
        ReferralCreate.model_validate(candidate_payload),
        referral(),
    )
