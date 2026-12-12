"""Google Gemini AI integration service using the official google-genai SDK."""

import asyncio
import logging
from typing import Any

from google import genai
from google.genai import errors as genai_errors
from google.genai import types

from app.config import Settings
from app.core.prompts import CAUTION_SAFETY_ADDENDUM, MEDICAL_SYSTEM_PROMPT
from app.schemas.chat import ChatHistoryItem
from app.schemas.response import SafetyMetadata

logger = logging.getLogger("medibot.gemini")

_TRANSIENT_STATUS_CODES = {429, 500, 502, 503, 504}


class GeminiServiceError(Exception):
    """Base error raised by GeminiService with safe user-facing detail."""

    def __init__(
        self,
        message: str,
        *,
        error_code: str,
        status_code: int,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.error_code = error_code
        self.status_code = status_code


class GeminiNotConfiguredError(GeminiServiceError):
    """Raised when GEMINI_API_KEY is missing or blank."""

    def __init__(self) -> None:
        super().__init__(
            "MediBot AI is not configured yet. Please set GEMINI_API_KEY on the backend server.",
            error_code="ai_not_configured",
            status_code=503,
        )


class GeminiTimeoutError(GeminiServiceError):
    """Raised when Gemini does not respond within the configured timeout."""

    def __init__(self) -> None:
        super().__init__(
            "The AI service took too long to respond. Please try again in a moment.",
            error_code="ai_timeout",
            status_code=504,
        )


class GeminiRateLimitError(GeminiServiceError):
    """Raised when upstream Gemini quota/rate limits reject requests."""

    def __init__(self) -> None:
        super().__init__(
            "The AI provider is temporarily rate-limited. Please wait a few seconds and retry.",
            error_code="ai_rate_limited",
            status_code=429,
        )


class GeminiUnavailableError(GeminiServiceError):
    """Raised when Gemini returns an invalid/empty output or upstream error."""

    def __init__(
        self,
        message: str = "The AI service is currently unavailable. Please try again shortly.",
    ) -> None:
        super().__init__(
            message,
            error_code="ai_unavailable",
            status_code=502,
        )


class GeminiService:
    """Encapsulates Google Gen AI SDK calls, retries, timeouts, and output validation."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._client: genai.Client | None = None

    def _get_client(self) -> genai.Client:
        """Lazily construct a genai.Client only when GEMINI_API_KEY is present."""
        if not self._settings.is_ai_configured:
            raise GeminiNotConfiguredError()
        if self._client is None:
            self._client = genai.Client(api_key=self._settings.gemini_api_key)
        return self._client

    @staticmethod
    def build_contents(
        history: list[ChatHistoryItem], message: str
    ) -> list[types.Content]:
        """Convert chat history and current user message into Gemini Content turns."""
        contents: list[types.Content] = []
        for item in history:
            gemini_role = "model" if item.role == "assistant" else "user"
            contents.append(
                types.Content(
                    role=gemini_role,
                    parts=[types.Part.from_text(text=item.content)],
                )
            )

        contents.append(
            types.Content(
                role="user",
                parts=[types.Part.from_text(text=message)],
            )
        )
        return contents

    @staticmethod
    def build_system_instruction(safety: SafetyMetadata) -> str:
        """Select system prompt including caution guidance when relevant."""
        if safety.urgency_level == "caution":
            return f"{MEDICAL_SYSTEM_PROMPT}\n\n{CAUTION_SAFETY_ADDENDUM}"
        return MEDICAL_SYSTEM_PROMPT

    @staticmethod
    def _extract_valid_text(response: Any) -> str:
        """Validate and extract non-empty markdown response text."""
        raw_text = getattr(response, "text", None)
        if not isinstance(raw_text, str):
            raise GeminiUnavailableError(
                "The AI service returned an unreadable response. Please retry."
            )
        cleaned = raw_text.strip()
        if not cleaned:
            raise GeminiUnavailableError(
                "The AI service returned an empty response. Please rephrase or retry."
            )
        return cleaned

    async def generate_reply(
        self,
        *,
        message: str,
        history: list[ChatHistoryItem],
        safety: SafetyMetadata,
    ) -> str:
        """Send conversation context to Gemini with timeout and bounded retries."""
        client = self._get_client()
        contents = self.build_contents(history, message)
        config = types.GenerateContentConfig(
            system_instruction=self.build_system_instruction(safety),
            temperature=0.4,
            max_output_tokens=1600,
        )

        max_retries = self._settings.gemini_max_retries
        last_error: GeminiServiceError | None = None

        for attempt in range(max_retries + 1):
            try:
                response = await asyncio.wait_for(
                    client.aio.models.generate_content(
                        model=self._settings.gemini_model,
                        contents=contents,
                        config=config,
                    ),
                    timeout=self._settings.request_timeout_seconds,
                )
                return self._extract_valid_text(response)

            except TimeoutError:
                logger.warning(
                    "Gemini request timed out on attempt %d/%d",
                    attempt + 1,
                    max_retries + 1,
                )
                last_error = GeminiTimeoutError()

            except genai_errors.APIError as exc:
                status_code = getattr(exc, "code", None)
                logger.warning(
                    "Gemini API error (status=%s) on attempt %d/%d",
                    status_code,
                    attempt + 1,
                    max_retries + 1,
                )
                if status_code == 429:
                    last_error = GeminiRateLimitError()
                elif status_code in (401, 403):
                    # Non-retryable authentication/authorization failure
                    raise GeminiUnavailableError(
                        "Gemini API authentication failed. Please check the backend API key configuration."
                    ) from exc
                elif status_code in _TRANSIENT_STATUS_CODES:
                    last_error = GeminiUnavailableError()
                else:
                    raise GeminiUnavailableError() from exc

            except GeminiUnavailableError:
                # Empty/unusable model output — do not fabricate; surface safely
                raise

            except (OSError, ConnectionError) as exc:
                logger.warning(
                    "Network error contacting Gemini on attempt %d/%d",
                    attempt + 1,
                    max_retries + 1,
                )
                last_error = GeminiUnavailableError()
                if attempt >= max_retries:
                    raise last_error from exc

            except Exception as exc:
                logger.exception("Unexpected failure calling Gemini SDK")
                raise GeminiUnavailableError() from exc

            if attempt < max_retries:
                await asyncio.sleep(0.5 * (2**attempt))

        assert last_error is not None
        raise last_error
