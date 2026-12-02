from datetime import UTC, date, datetime
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class Urgency(StrEnum):
    ROUTINE = "Routine"
    URGENT = "Urgent"


class WorkflowStatus(StrEnum):
    RECEIVED = "Received"
    AWAITING_AUTHORIZATION = "Awaiting Authorization"
    CLOSED_COMPLETE = "Closed Complete"
    DUPLICATE_REVIEW = "Duplicate Review"
    NEEDS_INFORMATION = "Needs Information"
    READY_TO_SCHEDULE = "Ready to Schedule"
    SCHEDULED = "Scheduled"


class NotificationStatus(StrEnum):
    SENT = "sent"
    FALLBACK = "fallback"


class ReferralCreate(BaseModel):
    referral_id: str = Field(min_length=1, max_length=30)
    received_at: datetime
    site: str = Field(min_length=1, max_length=80)
    source_channel: str = Field(min_length=1, max_length=80)
    patient_id: str = Field(min_length=1, max_length=40)
    payer: str = Field(min_length=1, max_length=100)
    plan: str = Field(min_length=1, max_length=100)
    service_line: str = Field(min_length=1, max_length=100)
    urgency: Urgency
    referring_provider_id: str = Field(min_length=1, max_length=40)
    referral_order_present_at_intake: bool
    clinical_notes_complete_at_intake: bool
    member_id_present_at_intake: bool
    authorization_required: bool
    authorization_status: str = Field(min_length=1, max_length=40)
    missing_information_at_intake: bool
    suspected_duplicate_at_intake: bool
    any_intake_issue_at_intake: bool
    initial_issue_category: str = Field(min_length=1, max_length=100)
    workflow_status: WorkflowStatus
    assigned_coordinator: str | None = Field(default=None, max_length=100)
    last_follow_up_date: date | None = None
    days_open: int = Field(ge=0)
    next_action: str | None = Field(default=None, max_length=500)
    ready_date: date | None = None
    days_to_ready: int | None = Field(default=None, ge=0)
    possible_match_referral_id: str | None = Field(default=None, max_length=30)

    @field_validator(
        "referral_id",
        "site",
        "source_channel",
        "patient_id",
        "payer",
        "plan",
        "service_line",
        "referring_provider_id",
        "authorization_status",
        "initial_issue_category",
    )
    @classmethod
    def required_text_must_not_be_blank(cls, value: str) -> str:
        normalized_value = value.strip()
        if not normalized_value:
            raise ValueError("This field must not be blank.")
        return normalized_value

    @field_validator(
        "assigned_coordinator",
        "next_action",
        "possible_match_referral_id",
    )
    @classmethod
    def normalize_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        normalized_value = value.strip()
        return normalized_value or None

    @field_validator("received_at")
    @classmethod
    def received_at_must_have_timezone(cls, value: datetime) -> datetime:
        if value.tzinfo is None:
            return value.replace(tzinfo=UTC)
        return value


class Referral(ReferralCreate):
    model_config = ConfigDict(from_attributes=True)


class ReferralSubmission(Referral):
    notification_status: NotificationStatus
    notification_message: str


class DuplicateReferralWarning(BaseModel):
    code: str = "duplicate_referral"
    message: str = "A referral with matching critical fields already exists."
    matching_referral_id: str


class ReferralStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    workflow_status: WorkflowStatus


class StatusHistoryEntry(BaseModel):
    audit_entry_id: UUID
    actor_user_id: UUID
    old_status: WorkflowStatus
    new_status: WorkflowStatus
    occurred_at: datetime
