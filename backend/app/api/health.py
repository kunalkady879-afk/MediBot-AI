"""Health and safe public configuration endpoints."""

from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends

from app.config import Settings, get_settings
from app.core.prompts import PUBLIC_MEDICAL_DISCLAIMER
from app.schemas.response import HealthResponse, PublicConfigResponse

router = APIRouter(tags=["System"])


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Check backend health",
    description="Returns service availability and whether Gemini credentials are configured.",
)
async def health_check(
    settings: Annotated[Settings, Depends(get_settings)],
) -> HealthResponse:
    """Return service readiness without exposing private configuration."""
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.app_version,
        ai_configured=settings.is_ai_configured,
        timestamp=datetime.now(UTC).isoformat(),
    )


@router.get(
    "/config",
    response_model=PublicConfigResponse,
    summary="Get public application configuration",
    description="Returns non-sensitive public configuration limits and disclaimer text.",
)
async def public_config(
    settings: Annotated[Settings, Depends(get_settings)],
) -> PublicConfigResponse:
    """Return public application limits and metadata; never return secrets."""
    return PublicConfigResponse(
        app_name=settings.app_name,
        tagline=settings.app_tagline,
        version=settings.app_version,
        ai_configured=settings.is_ai_configured,
        model=settings.gemini_model,
        max_message_length=settings.max_message_length,
        max_history_messages=settings.max_history_messages,
        rate_limit_requests=settings.rate_limit_requests,
        rate_limit_window_seconds=settings.rate_limit_window_seconds,
        disclaimer=PUBLIC_MEDICAL_DISCLAIMER,
    )
