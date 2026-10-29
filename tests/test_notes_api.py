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


async def test_create_then_find_note_by_title(client: AsyncClient) -> None:
    create_response = await client.post(
        "/api/notes",
        json={"title": "Sprint notes", "content": "Connect every layer."},
    )

    assert create_response.status_code == 201
    assert create_response.json()["title"] == "Sprint notes"

    find_response = await client.get("/api/notes", params={"title": "sprint notes"})

    assert find_response.status_code == 200
    assert find_response.json()["content"] == "Connect every layer."


async def test_duplicate_title_returns_conflict(client: AsyncClient) -> None:
    payload = {"title": "Demo", "content": "First version"}
    assert (await client.post("/api/notes", json=payload)).status_code == 201

    response = await client.post(
        "/api/notes",
        json={"title": "demo", "content": "Duplicate version"},
    )

    assert response.status_code == 409
    assert response.json() == {"detail": "A note with that title already exists."}


async def test_unknown_title_returns_not_found(client: AsyncClient) -> None:
    response = await client.get("/api/notes", params={"title": "missing"})

    assert response.status_code == 404
    assert response.json() == {"detail": "Note not found."}


async def test_blank_note_is_rejected(client: AsyncClient) -> None:
    response = await client.post(
        "/api/notes",
        json={"title": "   ", "content": "   "},
    )

    assert response.status_code == 422
