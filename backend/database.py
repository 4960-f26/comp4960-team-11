import os
from collections.abc import AsyncIterator
from typing import Protocol

import psycopg
from psycopg.rows import dict_row

from backend.models import Note, NoteCreate

DEFAULT_DATABASE_URL = "postgresql://notes:notes@localhost:5432/notes"


class DuplicateNoteTitleError(Exception):
    """Raised when a note already exists with the requested title."""


class NoteRepository(Protocol):
    async def create(self, note: NoteCreate) -> Note: ...

    async def find_by_title(self, title: str) -> Note | None: ...


class PostgresNoteRepository:
    def __init__(self, connection: psycopg.AsyncConnection) -> None:
        self.connection = connection

    async def create(self, note: NoteCreate) -> Note:
        try:
            cursor = await self.connection.execute(
                """
                INSERT INTO notes (title, content)
                VALUES (%s, %s)
                RETURNING id, title, content, created_at
                """,
                (note.title, note.content),
            )
            row = await cursor.fetchone()
            await self.connection.commit()
        except psycopg.errors.UniqueViolation as error:
            await self.connection.rollback()
            raise DuplicateNoteTitleError from error

        if row is None:
            raise RuntimeError("PostgreSQL did not return the created note")

        return Note.model_validate(row)

    async def find_by_title(self, title: str) -> Note | None:
        cursor = await self.connection.execute(
            """
            SELECT id, title, content, created_at
            FROM notes
            WHERE LOWER(title) = LOWER(%s)
            """,
            (title,),
        )
        row = await cursor.fetchone()

        return Note.model_validate(row) if row is not None else None


def get_database_url() -> str:
    return os.getenv("DATABASE_URL", DEFAULT_DATABASE_URL)


async def initialize_database() -> None:
    async with await psycopg.AsyncConnection.connect(get_database_url()) as connection:
        await connection.execute(
            """
            CREATE TABLE IF NOT EXISTS notes (
                id BIGSERIAL PRIMARY KEY,
                title VARCHAR(200) NOT NULL,
                content TEXT NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
            """
        )
        await connection.execute(
            """
            CREATE UNIQUE INDEX IF NOT EXISTS notes_title_lower_unique
            ON notes (LOWER(title))
            """
        )


async def get_note_repository() -> AsyncIterator[NoteRepository]:
    async with await psycopg.AsyncConnection.connect(
        get_database_url(), row_factory=dict_row
    ) as connection:
        yield PostgresNoteRepository(connection)
