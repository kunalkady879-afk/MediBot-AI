"""Response schemas for MediBot AI backend API."""

from typing import Literal

from pydantic import BaseModel, Field

SafetyUrgencyLevel = Literal["normal", "caution", "emergency", "self_harm"]


class EmergencyContactInfo(BaseModel):
    """Recommended emergency contact guidance."""

    region: str = Field(..., examples=["India"])
    number: str = Field(..., examples=["112"])
    description: str = Field(
        ..., examples=["National Emergency Helpline (Ambulance, Police, Fire)"]
    )


class SafetyMetadata(BaseModel):
    """Precautionary safety metadata returned alongside chat responses."""

    is_emergency: bool = False
    urgency_level: SafetyUrgencyLevel = "normal"
    category: str | None = None
    precautionary_notice: str | None = None
    emergency_numbers: list[EmergencyContactInfo] = Field(default_factory=list)
    source: Literal["ai", "safety_override"] = "ai"


class ChatResponse(BaseModel):
    """Structured AI response payload for POST /api/chat."""

    conversation_id: str
    response: str
    timestamp: str
    safety: SafetyMetadata
    model: str | None = None


class HealthResponse(BaseModel):
    """Health check response for GET /api/health."""

    status: Literal["ok"]
    service: str
    version: str
    ai_configured: bool
    timestamp: str


class PublicConfigResponse(BaseModel):
    """Safe public configuration returned by GET /api/config."""

    app_name: str
    tagline: str
    version: str
    ai_configured: bool
    model: str
    max_message_length: int
    max_history_messages: int
    rate_limit_requests: int
    rate_limit_window_seconds: int
    disclaimer: str


class ErrorResponse(BaseModel):
    """Standardized error payload without sensitive internals."""

    error: str
    message: str
    detail: str | None = None
