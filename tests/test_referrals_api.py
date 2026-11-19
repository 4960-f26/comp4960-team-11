from copy import deepcopy

import pytest
from httpx2 import ASGITransport, AsyncClient

from backend.database import ReferralNotFoundError, get_referral_repository
from backend.duplicate_referrals import referrals_match
from backend.main import create_app
from backend.models import Referral, ReferralCreate

pytestmark = pytest.mark.anyio


def referral_payload(referral_id: str = "CC-2026-0001") -> dict[str, object]:
    return {
        "referral_id": referral_id,
        "received_at": "2026-08-04T12:00:00Z",
        "site": "Central",
        "source_channel": "Fax",
        "patient_id": "SYN-P0001",
        "payer": "Northstar Health",
        "plan": "Select HMO",
        "service_line": "Gastroenterology",
        "urgency": "Urgent",
        "referring_provider_id": "SYN-RP-001",
        "referral_order_present_at_intake": True,
        "clinical_notes_complete_at_intake": True,
        "member_id_present_at_intake": True,
        "authorization_required": True,
        "authorization_status": "Pending",
        "missing_information_at_intake": False,
        "suspected_duplicate_at_intake": False,
        "any_intake_issue_at_intake": False,
        "initial_issue_category": "No issue",
        "workflow_status": "Awaiting Authorization",
        "assigned_coordinator": "Coordinator B",
        "last_follow_up_date": "2026-08-04",
        "days_open": 29,
        "next_action": "Check payer portal",
        "ready_date": None,
        "days_to_ready": None,
        "possible_match_referral_id": None,
    }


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
        return list(reversed(self.referrals))

    async def update(self, referral_id: str, referral: ReferralCreate) -> Referral:
        for index, current in enumerate(self.referrals):
            if current.referral_id == referral_id:
                updated = Referral.model_validate(referral)
                self.referrals[index] = updated
                return updated
        raise ReferralNotFoundError(referral_id)


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.fixture
async def client() -> AsyncClient:
    repository = InMemoryReferralRepository()
    app = create_app(initialize_schema=False)

    async def override_repository() -> InMemoryReferralRepository:
        return repository

    app.dependency_overrides[get_referral_repository] = override_repository

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as test_client:
        yield test_client


async def test_create_referral_returns_all_intake_fields(
    client: AsyncClient,
) -> None:
    payload = referral_payload()

    response = await client.post("/api/referrals", json=payload)

    assert response.status_code == 201
    body = response.json()
    assert body["referral_id"] == "CC-2026-0001"
    assert body["patient_id"] == "SYN-P0001"
    assert body["workflow_status"] == "Awaiting Authorization"
    assert body["notification_status"] == "fallback"
    for field, value in payload.items():
        if field != "received_at":
            assert body[field] == value


async def test_duplicate_referral_returns_warning_without_saving(
    client: AsyncClient,
) -> None:
    await client.post("/api/referrals", json=referral_payload("CC-2026-0001"))

    response = await client.post(
        "/api/referrals",
        json=referral_payload("CC-2026-0002"),
    )

    assert response.status_code == 409
    assert response.json()["detail"] == {
        "code": "duplicate_referral",
        "message": "A referral with matching critical fields already exists.",
        "matching_referral_id": "CC-2026-0001",
    }
    listed = await client.get("/api/referrals")
    assert [row["referral_id"] for row in listed.json()] == ["CC-2026-0001"]


async def test_duplicate_referral_can_be_explicitly_bypassed(
    client: AsyncClient,
) -> None:
    await client.post("/api/referrals", json=referral_payload("CC-2026-0001"))

    response = await client.post(
        "/api/referrals?bypass_duplicate_warning=true",
        json=referral_payload("CC-2026-0002"),
    )

    assert response.status_code == 201
    assert response.json()["suspected_duplicate_at_intake"] is True
    assert response.json()["possible_match_referral_id"] == "CC-2026-0001"
    listed = await client.get("/api/referrals")
    assert len(listed.json()) == 2


async def test_existing_referral_id_returns_a_clear_conflict(
    client: AsyncClient,
) -> None:
    payload = referral_payload("CC-2026-0001")
    await client.post("/api/referrals", json=payload)

    response = await client.post("/api/referrals", json=payload)

    assert response.status_code == 409
    assert response.json()["detail"] == (
        "Referral ID CC-2026-0001 already exists. Enter a unique Referral ID."
    )
    listed = await client.get("/api/referrals")
    assert len(listed.json()) == 1


async def test_referral_with_different_critical_field_is_not_a_duplicate(
    client: AsyncClient,
) -> None:
    await client.post("/api/referrals", json=referral_payload("CC-2026-0001"))
    distinct = referral_payload("CC-2026-0002")
    distinct["service_line"] = "Cardiology"

    response = await client.post("/api/referrals", json=distinct)

    assert response.status_code == 201


async def test_list_referrals_returns_all_saved_referrals(client: AsyncClient) -> None:
    first_payload = referral_payload("CC-2026-0001")
    second_payload = referral_payload("CC-2026-0002")
    second_payload["patient_id"] = "SYN-P0002"

    await client.post("/api/referrals", json=first_payload)
    await client.post("/api/referrals", json=second_payload)
    response = await client.get("/api/referrals")

    assert response.status_code == 200
    assert [row["referral_id"] for row in response.json()] == [
        "CC-2026-0002",
        "CC-2026-0001",
    ]
    assert len(response.json()[0]) == 27


async def test_update_referral_replaces_the_saved_record(client: AsyncClient) -> None:
    payload = referral_payload()
    await client.post("/api/referrals", json=payload)
    payload["site"] = "North"
    payload["workflow_status"] = "Scheduled"

    response = await client.put("/api/referrals/CC-2026-0001", json=payload)

    assert response.status_code == 200
    assert response.json()["site"] == "North"
    assert response.json()["workflow_status"] == "Scheduled"
    listed = await client.get("/api/referrals")
    assert listed.json()[0]["site"] == "North"


async def test_update_referral_returns_not_found(client: AsyncClient) -> None:
    response = await client.put(
        "/api/referrals/CC-2026-9999",
        json=referral_payload("CC-2026-9999"),
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Referral CC-2026-9999 was not found."


async def test_update_referral_rejects_mismatched_ids(client: AsyncClient) -> None:
    response = await client.put(
        "/api/referrals/CC-2026-0001",
        json=referral_payload("CC-2026-0002"),
    )

    assert response.status_code == 409


async def test_update_referral_validates_required_fields(client: AsyncClient) -> None:
    payload = referral_payload()
    del payload["site"]

    response = await client.put("/api/referrals/CC-2026-0001", json=payload)

    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"][-1] == "site"


async def test_update_referral_rejects_negative_days(client: AsyncClient) -> None:
    payload = referral_payload()
    payload["days_open"] = -1

    response = await client.put("/api/referrals/CC-2026-0001", json=payload)

    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"][-1] == "days_open"


async def test_cors_preflight_allows_referral_updates(client: AsyncClient) -> None:
    response = await client.options(
        "/api/referrals/CC-2026-0001",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "PUT",
        },
    )

    assert response.status_code == 200
    assert "PUT" in response.headers["access-control-allow-methods"]


@pytest.mark.parametrize(
    "missing_field",
    [
        "referral_id",
        "received_at",
        "site",
        "source_channel",
        "patient_id",
        "payer",
        "plan",
        "service_line",
        "urgency",
        "referring_provider_id",
        "referral_order_present_at_intake",
        "clinical_notes_complete_at_intake",
        "member_id_present_at_intake",
        "authorization_required",
        "authorization_status",
        "missing_information_at_intake",
        "suspected_duplicate_at_intake",
        "any_intake_issue_at_intake",
        "initial_issue_category",
        "workflow_status",
        "days_open",
    ],
)
async def test_required_referral_field_is_identified(
    client: AsyncClient, missing_field: str
) -> None:
    payload = deepcopy(referral_payload())
    del payload[missing_field]

    response = await client.post("/api/referrals", json=payload)

    assert response.status_code == 422
    assert any(error["loc"][-1] == missing_field for error in response.json()["detail"])


async def test_blank_required_referral_field_is_rejected(
    client: AsyncClient,
) -> None:
    payload = referral_payload()
    payload["referral_id"] = "   "

    response = await client.post("/api/referrals", json=payload)

    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"][-1] == "referral_id"


async def test_invalid_workflow_status_is_rejected(client: AsyncClient) -> None:
    payload = referral_payload()
    payload["workflow_status"] = "Unknown"

    response = await client.post("/api/referrals", json=payload)

    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"][-1] == "workflow_status"
