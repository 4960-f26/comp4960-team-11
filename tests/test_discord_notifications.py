from datetime import UTC, datetime
from unittest.mock import AsyncMock

import pytest
from httpx2 import ASGITransport, AsyncClient

from backend.database import get_referral_repository
from backend.main import create_app, get_referral_notifier
from backend.models import NotificationStatus, Referral, ReferralCreate
from backend.notifications import (
    DiscordHttpResponse,
    DiscordReferralNotifier,
)

pytestmark = pytest.mark.anyio

BOT_TOKEN = "test-bot-token"
CHANNEL_ID = "123456789"


class InMemoryReferralRepository:
    def __init__(self) -> None:
        self.referrals: list[Referral] = []

    async def create(self, referral: ReferralCreate) -> Referral:
        saved_referral = Referral(
            **referral.model_dump(),
            referral_id=f"REF-{len(self.referrals) + 1:06d}",
            workflow_status="Received",
            received_at=datetime.now(UTC),
        )
        self.referrals.append(saved_referral)
        return saved_referral


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.fixture
def referral() -> Referral:
    return Referral(
        referral_id="REF-000001",
        patient_id="SYN-1042",
        patient_name="Avery Morgan",
        referring_provider="Dr. Morgan Lee",
        requested_specialist="Cardiology",
        reason="Persistent palpitations",
        urgency="Urgent",
        supporting_details="Synthetic ECG report attached.",
        workflow_status="Received",
        received_at=datetime(2026, 11, 12, 22, 30, tzinfo=UTC),
    )


async def test_discord_adapter_sends_patient_status_and_timestamp_embed(
    referral: Referral,
) -> None:
    discord_post = AsyncMock(
        return_value=DiscordHttpResponse(
            status_code=200,
            body={"id": "discord-message-1", "channel_id": CHANNEL_ID},
        )
    )

    notifier = DiscordReferralNotifier(
        BOT_TOKEN, CHANNEL_ID, post_json=discord_post
    )

    result = await notifier.notify(referral)

    discord_post.assert_awaited_once()
    url, payload, headers, timeout_seconds = discord_post.await_args.args
    assert url == "https://discord.com/api/v10/channels/123456789/messages"
    assert headers == {"Authorization": "Bot test-bot-token"}
    assert timeout_seconds == 3.0
    assert payload["allowed_mentions"] == {"parse": []}
    assert "content" not in payload
    assert payload["embeds"] == [
        {
            "title": "New referral received",
            "description": "A referral is ready for coordinator review.",
            "color": 0x216E57,
            "fields": [
                {"name": "Patient", "value": "Avery Morgan", "inline": True},
                {"name": "Request status", "value": "Received", "inline": True},
            ],
            "footer": {"text": "CommunityCare Referral Tracker"},
            "timestamp": "2026-11-12T22:30:00+00:00",
        }
    ]
    assert "REF-000001" not in str(payload)
    assert "Persistent palpitations" not in str(payload)
    assert result.status is NotificationStatus.SENT
    assert result.message == "Discord notification sent."


async def test_discord_adapter_retries_malformed_response_then_falls_back(
    referral: Referral,
) -> None:
    malformed_post = AsyncMock(
        return_value=DiscordHttpResponse(
            status_code=200,
            body={"id": 123, "channel_id": 456},
        )
    )
    notifier = DiscordReferralNotifier(
        BOT_TOKEN, CHANNEL_ID, post_json=malformed_post
    )

    result = await notifier.notify(referral)

    assert malformed_post.await_count == 2
    assert result.status is NotificationStatus.FALLBACK
    assert "referral is saved" in result.message


async def test_discord_rejected_message_submission_falls_back(
    referral: Referral,
    caplog: pytest.LogCaptureFixture,
) -> None:
    rejected_post = AsyncMock(
        return_value=DiscordHttpResponse(
            status_code=400,
            body={"message": "Invalid Form Body"},
        )
    )
    notifier = DiscordReferralNotifier(
        BOT_TOKEN, CHANNEL_ID, post_json=rejected_post
    )

    result = await notifier.notify(referral)

    assert rejected_post.await_count == 2
    assert result.status is NotificationStatus.FALLBACK
    assert "notify coordinators manually" in result.message
    assert "reason=http_400, attempts=2" in caplog.text


async def test_discord_api_outage_keeps_referral_submission_working(
    caplog: pytest.LogCaptureFixture,
) -> None:
    repository = InMemoryReferralRepository()
    failed_post = AsyncMock(
        return_value=DiscordHttpResponse(
            status_code=503,
            body={"message": "Service unavailable"},
        )
    )
    notifier = DiscordReferralNotifier(
        BOT_TOKEN, CHANNEL_ID, post_json=failed_post
    )
    app = create_app(initialize_schema=False)

    async def override_repository() -> InMemoryReferralRepository:
        return repository

    async def override_notifier() -> DiscordReferralNotifier:
        return notifier

    app.dependency_overrides[get_referral_repository] = override_repository
    app.dependency_overrides[get_referral_notifier] = override_notifier

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/referrals",
            json={
                "patient_id": "SYN-2048",
                "patient_name": "Jordan Ellis",
                "referring_provider": "Dr. Avery Patel",
                "requested_specialist": "Neurology",
                "reason": "Recurring headaches",
                "urgency": "Routine",
            },
        )

    assert response.status_code == 201
    assert response.json()["referral_id"] == "REF-000001"
    assert response.json()["notification_status"] == "fallback"
    assert "notify coordinators manually" in response.json()["notification_message"]
    assert len(repository.referrals) == 1
    assert failed_post.await_count == 2
    assert "reason=http_503, attempts=2" in caplog.text
