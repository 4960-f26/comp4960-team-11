from datetime import datetime
from enum import StrEnum

from pydantic import BaseModel, ConfigDict, Field, field_validator


class Urgency(StrEnum):
    ROUTINE = "Routine"
    URGENT = "Urgent"


class NotificationStatus(StrEnum):
    SENT = "sent"
    FALLBACK = "fallback"


class ReferralCreate(BaseModel):
    patient_id: str = Field(min_length=1, max_length=40)
    patient_name: str = Field(min_length=1, max_length=150)
    referring_provider: str = Field(min_length=1, max_length=150)
    requested_specialist: str = Field(min_length=1, max_length=150)
    reason: str = Field(min_length=1, max_length=2_000)
    urgency: Urgency
    supporting_details: str | None = Field(default=None, max_length=5_000)

    @field_validator(
        "patient_id",
        "patient_name",
        "referring_provider",
        "requested_specialist",
        "reason",
    )
    @classmethod
    def required_text_must_not_be_blank(cls, value: str) -> str:
        normalized_value = value.strip()
        if not normalized_value:
            raise ValueError("This field must not be blank.")
        return normalized_value

    @field_validator("supporting_details")
    @classmethod
    def normalize_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        normalized_value = value.strip()
        return normalized_value or None


class Referral(ReferralCreate):
    model_config = ConfigDict(from_attributes=True)

    referral_id: str
    workflow_status: str
    received_at: datetime


class ReferralSubmission(Referral):
    notification_status: NotificationStatus
    notification_message: str
