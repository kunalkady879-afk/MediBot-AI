"""Request schemas for chat interactions."""

from typing import Literal

from pydantic import AliasChoices, BaseModel, ConfigDict, Field, field_validator

ChatRole = Literal["user", "assistant"]


class ChatHistoryItem(BaseModel):
    """Single historical turn sent for conversation context."""

    model_config = ConfigDict(extra="forbid")

    role: ChatRole
    content: str = Field(
        ...,
        min_length=1,
        max_length=12000,
        description="Non-empty message text from a prior turn.",
    )
    timestamp: str | None = Field(default=None, max_length=64)

    @field_validator("content")
    @classmethod
    def _validate_non_blank_content(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("History message content cannot be blank.")
        return cleaned


class ChatRequest(BaseModel):
    """Payload accepted by POST /api/chat."""

    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    conversation_id: str | None = Field(
        default=None,
        max_length=128,
        description="Client conversation identifier. Generated if omitted.",
    )
    message: str = Field(
        ...,
        min_length=1,
        max_length=20000,
        description="Current user medical/healthcare question.",
    )
    history: list[ChatHistoryItem] = Field(
        default_factory=list,
        max_length=50,
        validation_alias=AliasChoices("history", "conversation_history"),
        description="Recent conversation turns for follow-up context.",
    )

    @field_validator("message")
    @classmethod
    def _validate_non_blank_message(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Message cannot be empty or whitespace only.")
        return cleaned

    @field_validator("conversation_id")
    @classmethod
    def _clean_conversation_id(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None
