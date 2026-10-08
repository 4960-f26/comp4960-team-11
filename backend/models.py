from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


class NoteCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    content: str = Field(min_length=1, max_length=10_000)

    @field_validator("title")
    @classmethod
    def title_must_not_be_blank(cls, title: str) -> str:
        normalized_title = title.strip()
        if not normalized_title:
            raise ValueError("Title must not be blank.")
        return normalized_title

    @field_validator("content")
    @classmethod
    def content_must_not_be_blank(cls, content: str) -> str:
        if not content.strip():
            raise ValueError("Content must not be blank.")
        return content


class Note(NoteCreate):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
