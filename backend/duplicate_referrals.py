from backend.models import ReferralCreate

# Operational fields such as status, coordinator, follow-up dates, and the generated
# referral ID may legitimately differ while the underlying referral is the same.
DUPLICATE_MATCH_FIELDS = (
    "patient_id",
    "payer",
    "plan",
    "service_line",
    "urgency",
    "referring_provider_id",
)


def referrals_match(
    candidate: ReferralCreate,
    existing: ReferralCreate,
) -> bool:
    return all(
        getattr(candidate, field) == getattr(existing, field)
        for field in DUPLICATE_MATCH_FIELDS
    )
