from datetime import UTC, datetime

import pytest
from httpx2 import ASGITransport, AsyncClient

from backend.database import get_referral_repository
from backend.main import create_app
from backend.models import Referral, ReferralCreate

pytestmark = pytest.mark.anyio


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
async def client() -> AsyncClient:
    repository = InMemoryReferralRepository()
    app = create_app(initialize_schema=False)

    async def override_repository() -> InMemoryReferralRepository:
        return repository

    app.dependency_overrides[get_referral_repository] = override_repository

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as test_client:
        yield test_client


async def test_create_referral_returns_id_and_received_status(
    client: AsyncClient,
) -> None:
    response = await client.post(
        "/api/referrals",
        json={
            "patient_id": "SYN-1042",
            "patient_name": "Avery Morgan",
            "referring_provider": "Dr. Morgan Lee",
            "requested_specialist": "Cardiology",
            "reason": "Persistent palpitations",
            "urgency": "Urgent",
            "supporting_details": "ECG report attached to the synthetic intake.",
        },
    )

    assert response.status_code == 201
    assert response.json()["referral_id"] == "REF-000001"
    assert response.json()["workflow_status"] == "Received"
    assert response.json()["patient_id"] == "SYN-1042"
    assert response.json()["patient_name"] == "Avery Morgan"


@pytest.mark.parametrize(
    "missing_field",
    [
        "patient_id",
        "patient_name",
        "referring_provider",
        "requested_specialist",
        "reason",
        "urgency",
    ],
)
async def test_required_referral_field_is_identified(
    client: AsyncClient, missing_field: str
) -> None:
    payload = {
        "patient_id": "SYN-1042",
        "patient_name": "Avery Morgan",
        "referring_provider": "Dr. Morgan Lee",
        "requested_specialist": "Cardiology",
        "reason": "Persistent palpitations",
        "urgency": "Routine",
    }
    del payload[missing_field]

    response = await client.post("/api/referrals", json=payload)

    assert response.status_code == 422
    assert any(error["loc"][-1] == missing_field for error in response.json()["detail"])


async def test_blank_required_referral_field_is_rejected(
    client: AsyncClient,
) -> None:
    response = await client.post(
        "/api/referrals",
        json={
            "patient_id": "   ",
            "patient_name": "Avery Morgan",
            "referring_provider": "Dr. Morgan Lee",
            "requested_specialist": "Cardiology",
            "reason": "Persistent palpitations",
            "urgency": "Routine",
        },
    )

    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"][-1] == "patient_id"


async def test_invalid_urgency_is_rejected(client: AsyncClient) -> None:
    response = await client.post(
        "/api/referrals",
        json={
            "patient_id": "SYN-1042",
            "patient_name": "Avery Morgan",
            "referring_provider": "Dr. Morgan Lee",
            "requested_specialist": "Cardiology",
            "reason": "Persistent palpitations",
            "urgency": "Emergency",
        },
    )

    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"][-1] == "urgency"
