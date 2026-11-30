import asyncio
import json
import logging
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from enum import StrEnum
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from backend.models import NotificationStatus, Referral, ReferralCreate

logger = logging.getLogger(__name__)

DISCORD_API_BASE_URL = "https://discord.com/api/v10"
COMMUNITYCARE_GREEN = 0x216E57
COMMUNITYCARE_WARNING = 0xC47A1B
COMMUNITYCARE_ERROR = 0xA33A32


class ReferralNotificationEvent(StrEnum):
    RECEIVED = "received"
    DUPLICATE_BLOCKED = "duplicate_blocked"
    DUPLICATE_BYPASSED = "duplicate_bypassed"
    SUBMISSION_FAILED = "submission_failed"


class DiscordNotificationError(Exception):
    def __init__(self, code: str) -> None:
        super().__init__(code)
        self.code = code


@dataclass(frozen=True)
class DiscordHttpResponse:
    status_code: int
    body: Any


@dataclass(frozen=True)
class NotificationResult:
    status: NotificationStatus
    message: str


PostJson = Callable[
    [str, dict[str, object], dict[str, str], float], Awaitable[DiscordHttpResponse]
]


class DiscordReferralNotifier:
    """Translate referral events into validated Discord bot messages."""

    def __init__(
        self,
        bot_token: str | None,
        channel_id: str | None,
        *,
        timeout_seconds: float = 3.0,
        post_json: PostJson | None = None,
    ) -> None:
        self.bot_token = bot_token
        self.channel_id = channel_id
        self.timeout_seconds = timeout_seconds
        self.post_json = post_json or _post_json

    async def notify(
        self,
        referral: Referral | ReferralCreate,
        *,
        event: ReferralNotificationEvent = ReferralNotificationEvent.RECEIVED,
    ) -> NotificationResult:
        if not self.bot_token or not self.channel_id:
            logger.warning(
                "Discord referral notification unavailable "
                "(reason=bot_not_configured)",
                extra={
                    "event": "discord_notification_fallback",
                    "reason": "bot_not_configured",
                    "attempts": 0,
                },
            )
            return self._fallback_result(event)

        payload: dict[str, object] = {
            "embeds": [
                _format_embed(
                    referral,
                    event=event,
                )
            ],
            "allowed_mentions": {"parse": []},
        }

        last_error = "unknown"
        for attempt in range(1, 3):
            try:
                response = await self.post_json(
                    _message_url(self.channel_id),
                    payload,
                    {"Authorization": f"Bot {self.bot_token}"},
                    self.timeout_seconds,
                )
                _validate_discord_response(response, self.channel_id)
                return NotificationResult(
                    status=NotificationStatus.SENT,
                    message=_success_message(event),
                )
            except DiscordNotificationError as error:
                last_error = error.code
                if attempt == 2:
                    break

        logger.warning(
            "Discord referral notification unavailable after retry "
            "(reason=%s, attempts=%d)",
            last_error,
            attempt,
            extra={
                "event": "discord_notification_fallback",
                "reason": last_error,
                "attempts": attempt,
            },
        )
        return self._fallback_result(event)

    @staticmethod
    def _fallback_result(event: ReferralNotificationEvent) -> NotificationResult:
        saved = event in {
            ReferralNotificationEvent.RECEIVED,
            ReferralNotificationEvent.DUPLICATE_BYPASSED,
        }
        return NotificationResult(
            status=NotificationStatus.FALLBACK,
            message=(
                "Discord notification could not be sent. "
                f"The referral {'is saved' if saved else 'was not saved'}; "
                "notify coordinators manually."
            ),
        )


def _format_embed(
    referral: Referral | ReferralCreate,
    *,
    event: ReferralNotificationEvent = ReferralNotificationEvent.RECEIVED,
) -> dict[str, object]:
    fields: list[dict[str, object]] = [
        {
            "name": "Referral ID",
            "value": referral.referral_id,
            "inline": True,
        },
        {
            "name": "Request status",
            "value": referral.workflow_status,
            "inline": True,
        },
    ]
    if event is not ReferralNotificationEvent.RECEIVED:
        outcome = {
            ReferralNotificationEvent.DUPLICATE_BLOCKED: "Blocked",
            ReferralNotificationEvent.DUPLICATE_BYPASSED: "Bypassed",
            ReferralNotificationEvent.SUBMISSION_FAILED: "Failed",
        }[event]
        fields.append(
            {
                "name": "Submission outcome",
                "value": outcome,
                "inline": True,
            }
        )
    if event in {
        ReferralNotificationEvent.DUPLICATE_BLOCKED,
        ReferralNotificationEvent.DUPLICATE_BYPASSED,
    }:
        fields.extend(
            [
                {
                    "name": "Possible match",
                    "value": referral.possible_match_referral_id or "Unknown",
                    "inline": True,
                },
            ]
        )

    return {
        "title": _event_title(event),
        "description": _event_description(event),
        "color": _event_color(event),
        "fields": fields,
        "footer": {"text": "CommunityCare Referral Tracker"},
        "timestamp": referral.received_at.isoformat(),
    }


def _event_title(event: ReferralNotificationEvent) -> str:
    return {
        ReferralNotificationEvent.RECEIVED: "New referral received",
        ReferralNotificationEvent.DUPLICATE_BLOCKED: (
            "Duplicate referral submission blocked"
        ),
        ReferralNotificationEvent.DUPLICATE_BYPASSED: "Duplicate warning bypassed",
        ReferralNotificationEvent.SUBMISSION_FAILED: "Referral submission failed",
    }[event]


def _event_description(event: ReferralNotificationEvent) -> str:
    return {
        ReferralNotificationEvent.RECEIVED: (
            "A referral is ready for coordinator review."
        ),
        ReferralNotificationEvent.DUPLICATE_BLOCKED: (
            "A matching referral was detected and the submission was blocked."
        ),
        ReferralNotificationEvent.DUPLICATE_BYPASSED: (
            "A coordinator submitted a referral after a duplicate warning."
        ),
        ReferralNotificationEvent.SUBMISSION_FAILED: (
            "A referral could not be saved and needs coordinator attention."
        ),
    }[event]


def _event_color(event: ReferralNotificationEvent) -> int:
    if event is ReferralNotificationEvent.RECEIVED:
        return COMMUNITYCARE_GREEN
    if event is ReferralNotificationEvent.SUBMISSION_FAILED:
        return COMMUNITYCARE_ERROR
    return COMMUNITYCARE_WARNING


def _success_message(event: ReferralNotificationEvent) -> str:
    return {
        ReferralNotificationEvent.RECEIVED: "Discord notification sent.",
        ReferralNotificationEvent.DUPLICATE_BLOCKED: (
            "Discord duplicate-blocked notification sent."
        ),
        ReferralNotificationEvent.DUPLICATE_BYPASSED: (
            "Discord duplicate-bypass notification sent."
        ),
        ReferralNotificationEvent.SUBMISSION_FAILED: (
            "Discord submission-failure notification sent."
        ),
    }[event]


def _message_url(channel_id: str) -> str:
    if not channel_id.isdecimal():
        raise DiscordNotificationError("invalid_channel_id")
    return f"{DISCORD_API_BASE_URL}/channels/{channel_id}/messages"


def _validate_discord_response(
    response: DiscordHttpResponse, expected_channel_id: str
) -> None:
    if response.status_code != 200:
        raise DiscordNotificationError(f"http_{response.status_code}")
    if not isinstance(response.body, dict):
        raise DiscordNotificationError("malformed_response")

    message_id = response.body.get("id")
    channel_id = response.body.get("channel_id")
    if not isinstance(message_id, str) or not message_id:
        raise DiscordNotificationError("malformed_response")
    if not isinstance(channel_id, str) or channel_id != expected_channel_id:
        raise DiscordNotificationError("malformed_response")


async def _post_json(
    url: str,
    payload: dict[str, object],
    headers: dict[str, str],
    timeout_seconds: float,
) -> DiscordHttpResponse:
    request = Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            **headers,
            "Content-Type": "application/json",
            "User-Agent": "CommunityCare-Referral-Tracker/1.0",
        },
        method="POST",
    )

    def send() -> DiscordHttpResponse:
        try:
            with urlopen(request, timeout=timeout_seconds) as response:
                status_code = response.status
                response_body = response.read()
        except HTTPError as error:
            raise DiscordNotificationError(f"http_{error.code}") from error
        except (TimeoutError, URLError, OSError) as error:
            raise DiscordNotificationError("connection_error") from error

        try:
            body = json.loads(response_body)
        except (UnicodeDecodeError, json.JSONDecodeError) as error:
            raise DiscordNotificationError("malformed_response") from error
        return DiscordHttpResponse(status_code=status_code, body=body)

    return await asyncio.to_thread(send)
