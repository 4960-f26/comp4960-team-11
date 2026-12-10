from datetime import UTC, datetime
from unittest.mock import AsyncMock

import pytest
from httpx2 import ASGITransport, AsyncClient

from backend.access_control import current_user
from backend.database import ReferralPersistenceError, get_referral_repository
from backend.duplicate_referrals import referrals_match
from backend.main import create_app, get_referral_notifier
from backend.models import NotificationStatus, Referral, ReferralCreate
from backend.notifications import (
    DiscordHttpResponse,
    DiscordReferralNotifier,
    NotificationResult,
    ReferralNotificationEvent,
)
from tests.test_referrals_api import coordinator, referral_payload

pytestmark = pytest.mark.anyio

BOT_TOKEN = "test-bot-token"
CHANNEL_ID = "123456789"


class InMemoryReferralRepository:
    def __init__(self) -> None:
        self.referrals: list[Referral] = []

    async def create(self, referral: ReferralCreate) -> Referral:
        saved_referral = Referral.model_validate(referral)
        self.referrals.append(saved_referral)
        return saved_referral

    async def find_duplicate(self, referral: ReferralCreate) -> Referral | None:
        return next(
            (
                existing
                for existing in reversed(self.referrals)
                if existing.referral_id != referral.referral_id
                and referrals_match(referral, existing)
            ),
            None,
        )

    async def get_by_id(self, referral_id: str) -> Referral | None:
        return next(
            (
                referral
                for referral in self.referrals
                if referral.referral_id == referral_id
            ),
            None,
        )

    async def list_all(self) -> list[Referral]:
        return list(self.referrals)


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.fixture
def referral() -> Referral:
    return Referral(
        referral_id="CC-2026-0001",
        received_at=datetime(2026, 8, 4, 12, 0, tzinfo=UTC),
        site="Central",
        source_channel="Fax",
        patient_id="SYN-P0001",
        payer="Northstar Health",
        plan="Select HMO",
        service_line="Gastroenterology",
        urgency="Urgent",
        referring_provider_id="SYN-RP-001",
        referral_order_present_at_intake=True,
        clinical_notes_complete_at_intake=True,
        member_id_present_at_intake=True,
        authorization_required=True,
        authorization_status="Pending",
        missing_information_at_intake=False,
        suspected_duplicate_at_intake=False,
        any_intake_issue_at_intake=False,
        initial_issue_category="No issue",
        workflow_status="Awaiting Authorization",
        assigned_coordinator="Coordinator B",
        last_follow_up_date="2026-08-04",
        days_open=29,
        next_action="Check payer portal",
        ready_date=None,
        days_to_ready=None,
        possible_match_referral_id=None,
    )


async def test_discord_adapter_sends_referral_status_and_timestamp_embed(
    referral: Referral,
) -> None:
    discord_post = AsyncMock(
        return_value=DiscordHttpResponse(
            status_code=200,
            body={"id": "discord-message-1", "channel_id": CHANNEL_ID},
        )
    )

    notifier = DiscordReferralNotifier(BOT_TOKEN, CHANNEL_ID, post_json=discord_post)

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
                {
                    "name": "Referral ID",
                    "value": "CC-2026-0001",
                    "inline": True,
                },
                {
                    "name": "Request status",
                    "value": "Awaiting Authorization",
                    "inline": True,
                },
            ],
            "footer": {"text": "CommunityCare Referral Tracker"},
            "timestamp": "2026-08-04T12:00:00+00:00",
        }
    ]
    assert "SYN-P0001" not in str(payload)
    assert "Northstar Health" not in str(payload)
    assert result.status is NotificationStatus.SENT
    assert result.message == "Discord notification sent."


async def test_discord_adapter_announces_duplicate_warning_bypass(
    referral: Referral,
) -> None:
    discord_post = AsyncMock(
        return_value=DiscordHttpResponse(
            status_code=200,
            body={"id": "discord-message-2", "channel_id": CHANNEL_ID},
        )
    )
    notifier = DiscordReferralNotifier(BOT_TOKEN, CHANNEL_ID, post_json=discord_post)
    bypassed_referral = referral.model_copy(
        update={
            "referral_id": "CC-2026-0002",
            "suspected_duplicate_at_intake": True,
            "possible_match_referral_id": "CC-2026-0001",
        }
    )

    result = await notifier.notify(
        bypassed_referral,
        event=ReferralNotificationEvent.DUPLICATE_BYPASSED,
    )

    payload = discord_post.await_args.args[1]
    embed = payload["embeds"][0]
    assert embed["title"] == "Duplicate warning bypassed"
    assert embed["color"] == 0xC47A1B
    assert {
        "name": "Submission outcome",
        "value": "Bypassed",
        "inline": True,
    } in embed["fields"]
    assert {
        "name": "Possible match",
        "value": "CC-2026-0001",
        "inline": True,
    } in embed["fields"]
    assert "SYN-P0001" not in str(payload)
    assert result.message == "Discord duplicate-bypass notification sent."


@pytest.mark.parametrize(
    ("event", "title", "outcome", "color"),
    [
        (
            ReferralNotificationEvent.DUPLICATE_BLOCKED,
            "Duplicate referral submission blocked",
            "Blocked",
            0xC47A1B,
        ),
        (
            ReferralNotificationEvent.SUBMISSION_FAILED,
            "Referral submission failed",
            "Failed",
            0xA33A32,
        ),
    ],
)
async def test_discord_adapter_formats_unsaved_submission_alerts(
    referral: Referral,
    event: ReferralNotificationEvent,
    title: str,
    outcome: str,
    color: int,
) -> None:
    discord_post = AsyncMock(
        return_value=DiscordHttpResponse(
            status_code=200,
            body={"id": "discord-message-3", "channel_id": CHANNEL_ID},
        )
    )
    notifier = DiscordReferralNotifier(BOT_TOKEN, CHANNEL_ID, post_json=discord_post)
    attempted_referral = referral.model_copy(
        update={"possible_match_referral_id": "CC-2026-0000"}
    )

    await notifier.notify(attempted_referral, event=event)

    payload = discord_post.await_args.args[1]
    embed = payload["embeds"][0]
    assert embed["title"] == title
    assert embed["color"] == color
    assert {
        "name": "Submission outcome",
        "value": outcome,
        "inline": True,
    } in embed["fields"]
    assert "SYN-P0001" not in str(payload)
    assert "Northstar Health" not in str(payload)


async def test_discord_adapter_retries_malformed_response_then_falls_back(
    referral: Referral,
) -> None:
    malformed_post = AsyncMock(
        return_value=DiscordHttpResponse(
            status_code=200,
            body={"id": 123, "channel_id": 456},
        )
    )
    notifier = DiscordReferralNotifier(BOT_TOKEN, CHANNEL_ID, post_json=malformed_post)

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
    notifier = DiscordReferralNotifier(BOT_TOKEN, CHANNEL_ID, post_json=rejected_post)

    result = await notifier.notify(referral)

    assert rejected_post.await_count == 2
    assert result.status is NotificationStatus.FALLBACK
    assert "notify coordinators manually" in result.message
    assert "reason=http_400, attempts=2" in caplog.text


async def test_discord_api_outage_keeps_referral_submission_working(
    referral: Referral,
    caplog: pytest.LogCaptureFixture,
) -> None:
    repository = InMemoryReferralRepository()
    failed_post = AsyncMock(
        return_value=DiscordHttpResponse(
            status_code=503,
            body={"message": "Service unavailable"},
        )
    )
    notifier = DiscordReferralNotifier(BOT_TOKEN, CHANNEL_ID, post_json=failed_post)
    app = create_app(initialize_schema=False)
    app.dependency_overrides[current_user] = coordinator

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
            json=referral.model_dump(mode="json"),
        )

    assert response.status_code == 201
    assert response.json()["referral_id"] == "CC-2026-0001"
    assert response.json()["notification_status"] == "fallback"
    assert "notify coordinators manually" in response.json()["notification_message"]
    assert len(repository.referrals) == 1
    assert failed_post.await_count == 2
    assert "reason=http_503, attempts=2" in caplog.text
    [record] = [
        record
        for record in caplog.records
        if record.name == "backend.notifications"
    ]
    assert record.__dict__["event"] == "discord_notification_fallback"
    assert record.__dict__["reason"] == "http_503"
    assert record.__dict__["attempts"] == 2


async def test_duplicate_warning_blocks_then_notifies_on_explicit_bypass() -> None:
    repository = InMemoryReferralRepository()
    notifier = AsyncMock(spec=DiscordReferralNotifier)
    notifier.notify.return_value = NotificationResult(
        status=NotificationStatus.SENT,
        message="Discord notification sent.",
    )
    app = create_app(initialize_schema=False)
    app.dependency_overrides[current_user] = coordinator

    async def override_repository() -> InMemoryReferralRepository:
        return repository

    async def override_notifier() -> DiscordReferralNotifier:
        return notifier

    app.dependency_overrides[get_referral_repository] = override_repository
    app.dependency_overrides[get_referral_notifier] = override_notifier
    first = referral_payload("CC-2026-0001")
    duplicate = referral_payload("CC-2026-0002")

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        assert (await client.post("/api/referrals", json=first)).status_code == 201
        notifier.notify.reset_mock()

        blocked = await client.post("/api/referrals", json=duplicate)

        assert blocked.status_code == 409
        notifier.notify.assert_awaited_once()
        assert notifier.notify.await_args.kwargs == {
            "event": ReferralNotificationEvent.DUPLICATE_BLOCKED
        }
        assert len(repository.referrals) == 1
        notifier.notify.reset_mock()

        bypassed = await client.post(
            "/api/referrals?bypass_duplicate_warning=true",
            json=duplicate,
        )

    assert bypassed.status_code == 201
    notifier.notify.assert_awaited_once()
    saved_referral = notifier.notify.await_args.args[0]
    assert saved_referral.suspected_duplicate_at_intake is True
    assert saved_referral.possible_match_referral_id == "CC-2026-0001"
    assert notifier.notify.await_args.kwargs == {
        "event": ReferralNotificationEvent.DUPLICATE_BYPASSED
    }


async def test_reused_referral_id_sends_duplicate_blocked_alert() -> None:
    repository = InMemoryReferralRepository()
    notifier = AsyncMock(spec=DiscordReferralNotifier)
    notifier.notify.return_value = NotificationResult(
        status=NotificationStatus.SENT,
        message="Discord duplicate-blocked notification sent.",
    )
    app = create_app(initialize_schema=False)
    app.dependency_overrides[current_user] = coordinator

    async def override_repository() -> InMemoryReferralRepository:
        return repository

    async def override_notifier() -> DiscordReferralNotifier:
        return notifier

    app.dependency_overrides[get_referral_repository] = override_repository
    app.dependency_overrides[get_referral_notifier] = override_notifier
    payload = referral_payload("CC-2026-0001")

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        assert (await client.post("/api/referrals", json=payload)).status_code == 201
        notifier.notify.reset_mock()
        response = await client.post("/api/referrals", json=payload)

    assert response.status_code == 409
    notifier.notify.assert_awaited_once()
    attempted_referral = notifier.notify.await_args.args[0]
    assert attempted_referral.possible_match_referral_id == "CC-2026-0001"
    assert notifier.notify.await_args.kwargs == {
        "event": ReferralNotificationEvent.DUPLICATE_BLOCKED
    }


async def test_failed_save_sends_discord_alert_and_returns_readable_error() -> None:
    class FailingRepository(InMemoryReferralRepository):
        async def create(self, referral: ReferralCreate) -> Referral:
            raise ReferralPersistenceError(referral.referral_id)

    repository = FailingRepository()
    notifier = AsyncMock(spec=DiscordReferralNotifier)
    notifier.notify.return_value = NotificationResult(
        status=NotificationStatus.SENT,
        message="Discord submission-failure notification sent.",
    )
    app = create_app(initialize_schema=False)
    app.dependency_overrides[current_user] = coordinator

    async def override_repository() -> FailingRepository:
        return repository

    async def override_notifier() -> DiscordReferralNotifier:
        return notifier

    app.dependency_overrides[get_referral_repository] = override_repository
    app.dependency_overrides[get_referral_notifier] = override_notifier

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/referrals",
            json=referral_payload("CC-2026-0099"),
        )

    assert response.status_code == 503
    assert response.json()["detail"] == (
        "The referral could not be saved. Please try again or contact a coordinator."
    )
    notifier.notify.assert_awaited_once()
    assert notifier.notify.await_args.kwargs == {
        "event": ReferralNotificationEvent.SUBMISSION_FAILED
    }
    assert len(repository.referrals) == 0
