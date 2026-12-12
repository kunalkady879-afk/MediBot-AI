"""Chat API endpoint handling safety screening, context trimming, and Gemini calls."""

from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request

from app.config import Settings, get_settings
from app.core.security import InMemoryRateLimiter, get_client_ip
from app.schemas.chat import ChatRequest
from app.schemas.response import ChatResponse, ErrorResponse
from app.services.conversation_service import normalize_conversation_id, trim_history
from app.services.gemini_service import GeminiService, GeminiServiceError
from app.services.medical_safety import assess_message, build_emergency_response

router = APIRouter(tags=["Chat"])


def get_gemini_service(request: Request) -> GeminiService:
    """Resolve GeminiService instance from FastAPI app state."""
    return request.app.state.gemini_service


def get_rate_limiter(request: Request) -> InMemoryRateLimiter:
    """Resolve InMemoryRateLimiter instance from FastAPI app state."""
    return request.app.state.rate_limiter


@router.post(
    "/chat",
    response_model=ChatResponse,
    responses={
        422: {"model": ErrorResponse, "description": "Invalid chat request"},
        429: {"model": ErrorResponse, "description": "Rate limit exceeded"},
        502: {"model": ErrorResponse, "description": "Upstream AI service error"},
        503: {"model": ErrorResponse, "description": "Gemini API key not configured"},
        504: {"model": ErrorResponse, "description": "AI request timed out"},
    },
    summary="Send a medical or health question to MediBot AI",
    description=(
        "Evaluates precautionary emergency safety rules, trims conversation "
        "history to context limits, and generates a structured educational "
        "response via Google Gemini."
    ),
)
async def chat_endpoint(
    payload: ChatRequest,
    request: Request,
    settings: Annotated[Settings, Depends(get_settings)],
    gemini_service: Annotated[GeminiService, Depends(get_gemini_service)],
    rate_limiter: Annotated[InMemoryRateLimiter, Depends(get_rate_limiter)],
) -> ChatResponse:
    """Process a user chat message and return an AI response with safety metadata."""
    client_ip = get_client_ip(request)
    rate_result = rate_limiter.check(client_ip)
    if not rate_result.allowed:
        raise HTTPException(
            status_code=429,
            detail={
                "error": "rate_limit_exceeded",
                "message": (
                    f"Rate limit exceeded. Please wait {rate_result.retry_after_seconds} "
                    "seconds before sending another message."
                ),
            },
            headers={"Retry-After": str(rate_result.retry_after_seconds)},
        )

    if len(payload.message) > settings.max_message_length:
        raise HTTPException(
            status_code=422,
            detail={
                "error": "message_too_long",
                "message": (
                    f"Message exceeds the maximum allowed length of "
                    f"{settings.max_message_length} characters."
                ),
            },
        )

    conversation_id = normalize_conversation_id(payload.conversation_id)
    safety = assess_message(payload.message)
    now_iso = datetime.now(UTC).isoformat()

    # Prioritize immediate emergency guidance for active life-threatening or crisis prompts.
    if safety.is_emergency:
        emergency_markdown = build_emergency_response(safety)
        return ChatResponse(
            conversation_id=conversation_id,
            response=emergency_markdown,
            timestamp=now_iso,
            safety=safety,
            model=None,
        )

    trimmed_history = trim_history(payload.history, settings.max_history_messages)

    try:
        reply_text = await gemini_service.generate_reply(
            message=payload.message,
            history=trimmed_history,
            safety=safety,
        )
    except GeminiServiceError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={
                "error": exc.error_code,
                "message": exc.message,
            },
        ) from exc

    return ChatResponse(
        conversation_id=conversation_id,
        response=reply_text,
        timestamp=datetime.now(UTC).isoformat(),
        safety=safety,
        model=settings.gemini_model,
    )
