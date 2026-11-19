from collections.abc import Mapping

import pytest

from backend.database import PostgresReferralRepository, ReferralNotFoundError
from backend.models import ReferralCreate
from tests.test_referrals_api import referral_payload

pytestmark = pytest.mark.anyio


class StubCursor:
    def __init__(self, row: Mapping[str, object] | None) -> None:
        self.row = row

    async def fetchone(self) -> Mapping[str, object] | None:
        return self.row

    async def fetchall(self) -> list[Mapping[str, object]]:
        return [] if self.row is None else [self.row]


class StubConnection:
    def __init__(self, row: Mapping[str, object] | None) -> None:
        self.cursor = StubCursor(row)
        self.query = ""
        self.parameters: tuple[object, ...] = ()
        self.committed = False
        self.rolled_back = False

    async def execute(
        self, query: str, parameters: tuple[object, ...]
    ) -> StubCursor:
        self.query = query
        self.parameters = parameters
        return self.cursor

    async def commit(self) -> None:
        self.committed = True

    async def rollback(self) -> None:
        self.rolled_back = True


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


async def test_postgres_repository_updates_all_mutable_columns() -> None:
    payload = referral_payload()
    payload["site"] = "East"
    connection = StubConnection(payload)
    repository = PostgresReferralRepository(connection)  # type: ignore[arg-type]

    result = await repository.update(
        "CC-2026-0001",
        ReferralCreate.model_validate(payload),
    )

    assert "UPDATE referral_intake" in connection.query
    assert "SET\n                received_at" in connection.query
    assert "SET\n                referral_id" not in connection.query
    assert len(connection.parameters) == 27
    assert connection.parameters[1] == "East"
    assert connection.parameters[-1] == "CC-2026-0001"
    assert connection.committed is True
    assert result.site == "East"


async def test_postgres_repository_finds_matching_patient_referral() -> None:
    existing_payload = referral_payload("CC-2026-0001")
    connection = StubConnection(existing_payload)
    repository = PostgresReferralRepository(connection)  # type: ignore[arg-type]
    candidate = ReferralCreate.model_validate(
        referral_payload("CC-2026-0002")
    )

    result = await repository.find_duplicate(candidate)

    assert "WHERE patient_id = %s AND referral_id <> %s" in connection.query
    assert connection.parameters == ("SYN-P0001", "CC-2026-0002")
    assert result is not None
    assert result.referral_id == "CC-2026-0001"


async def test_postgres_repository_ignores_nonmatching_critical_fields() -> None:
    existing_payload = referral_payload("CC-2026-0001")
    connection = StubConnection(existing_payload)
    repository = PostgresReferralRepository(connection)  # type: ignore[arg-type]
    candidate_payload = referral_payload("CC-2026-0002")
    candidate_payload["payer"] = "Different Payer"

    result = await repository.find_duplicate(
        ReferralCreate.model_validate(candidate_payload)
    )

    assert result is None


async def test_postgres_repository_gets_referral_by_id() -> None:
    existing_payload = referral_payload("CC-2026-0001")
    connection = StubConnection(existing_payload)
    repository = PostgresReferralRepository(connection)  # type: ignore[arg-type]

    result = await repository.get_by_id("CC-2026-0001")

    assert "WHERE referral_id = %s" in connection.query
    assert connection.parameters == ("CC-2026-0001",)
    assert result is not None
    assert result.referral_id == "CC-2026-0001"


async def test_postgres_repository_rolls_back_when_referral_is_missing() -> None:
    connection = StubConnection(None)
    repository = PostgresReferralRepository(connection)  # type: ignore[arg-type]

    with pytest.raises(ReferralNotFoundError):
        await repository.update(
            "CC-2026-9999",
            ReferralCreate.model_validate(referral_payload("CC-2026-9999")),
        )

    assert connection.rolled_back is True
    assert connection.committed is False
