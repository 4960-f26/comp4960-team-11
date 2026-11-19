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
