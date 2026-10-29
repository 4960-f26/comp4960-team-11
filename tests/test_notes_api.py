from datetime import UTC, datetime

import pytest
from httpx2 import ASGITransport, AsyncClient

from backend.database import DuplicateNoteTitleError, get_note_repository
from backend.main import create_app
from backend.models import Note, NoteCreate

pytestmark = pytest.mark.anyio


class InMemoryNoteRepository:
    def __init__(self) -> None:
        self.notes: dict[str, Note] = {}

    async def create(self, note: NoteCreate) -> Note:
        key = note.title.casefold()
        if key in self.notes:
            raise DuplicateNoteTitleError

        saved_note = Note(
            id=len(self.notes) + 1,
            title=note.title,
            content=note.content,
            created_at=datetime.now(UTC),
        )
        self.notes[key] = saved_note
        return saved_note

    async def find_by_title(self, title: str) -> Note | None:
        return self.notes.get(title.casefold())


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.fixture
async def client() -> AsyncClient:
    repository = InMemoryNoteRepository()
    app = create_app(initialize_schema=False)

    async def override_repository() -> InMemoryNoteRepository:
        return repository

    app.dependency_overrides[get_note_repository] = override_repository

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as test_client:
        yield test_client


async def test_submission_is_saved_and_found_by_referral_identifier(
    client: AsyncClient,
) -> None:
    """Happy path: proposal criteria 1, 3, and 4."""
    create_response = await client.post(
        "/api/notes",
        json={
            "title": "REF-1001",
            "content": "Synthetic referral intake for cardiology.",
        },
    )

    assert create_response.status_code == 201
    assert create_response.json()["id"] == 1

    find_response = await client.get("/api/notes", params={"title": "REF-1001"})

    assert find_response.status_code == 200
    assert (
        find_response.json()["content"]
        == "Synthetic referral intake for cardiology."
    )


async def test_duplicate_identifier_is_rejected_regardless_of_case(
    client: AsyncClient,
) -> None:
    """Edge case: SRS US-03 possible-duplicate handling."""
    payload = {"title": "REF-2002", "content": "Original synthetic referral."}
    assert (await client.post("/api/notes", json=payload)).status_code == 201

    response = await client.post(
        "/api/notes",
        json={"title": "ref-2002", "content": "Possible duplicate referral."},
    )

    assert response.status_code == 409
    assert response.json() == {"detail": "A note with that title already exists."}


async def test_blank_required_identifier_is_identified(client: AsyncClient) -> None:
    """Error case: SRS US-01 required-field validation."""
    response = await client.post(
        "/api/notes",
        json={"title": "   ", "content": "Otherwise valid synthetic intake."},
    )

    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", "title"]
