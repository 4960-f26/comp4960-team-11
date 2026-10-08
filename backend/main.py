import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware

from backend.database import (
    DuplicateNoteTitleError,
    NoteRepository,
    get_note_repository,
    initialize_database,
)
from backend.models import Note, NoteCreate


def frontend_origins() -> list[str]:
    configured_origins = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
    return [
        origin.strip() for origin in configured_origins.split(",") if origin.strip()
    ]


def create_app(*, initialize_schema: bool = True) -> FastAPI:
    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        if initialize_schema:
            await initialize_database()
        yield

    application = FastAPI(
        title="Notes API",
        description="Walking-skeleton API backed by PostgreSQL.",
        lifespan=lifespan,
    )
    application.add_middleware(
        CORSMiddleware,
        allow_origins=frontend_origins(),
        allow_credentials=True,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
    )

    @application.get("/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    @application.post(
        "/api/notes", response_model=Note, status_code=status.HTTP_201_CREATED
    )
    async def create_note(
        note: NoteCreate,
        repository: Annotated[NoteRepository, Depends(get_note_repository)],
    ) -> Note:
        try:
            return await repository.create(note)
        except DuplicateNoteTitleError as error:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A note with that title already exists.",
            ) from error

    @application.get("/api/notes", response_model=Note)
    async def find_note(
        repository: Annotated[NoteRepository, Depends(get_note_repository)],
        title: Annotated[str, Query(min_length=1, max_length=200)],
    ) -> Note:
        normalized_title = title.strip()
        if not normalized_title:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Title must not be blank.",
            )

        note = await repository.find_by_title(normalized_title)
        if note is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Note not found.",
            )
        return note

    return application


app = create_app()
