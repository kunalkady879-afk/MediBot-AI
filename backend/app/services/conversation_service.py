"""Conversation context normalization and history trimming utilities."""

import uuid

from app.schemas.chat import ChatHistoryItem


def normalize_conversation_id(conversation_id: str | None) -> str:
    """Return a clean conversation ID, generating a UUID4 when omitted."""
    if conversation_id and conversation_id.strip():
        return conversation_id.strip()
    return f"conv_{uuid.uuid4().hex[:16]}"


def trim_history(
    history: list[ChatHistoryItem], max_messages: int
) -> list[ChatHistoryItem]:
    """Keep only the most recent `max_messages` turns within context budget."""
    if max_messages <= 0:
        return []
    if len(history) <= max_messages:
        return list(history)
    return list(history[-max_messages:])
