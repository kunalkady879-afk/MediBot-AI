"""Application settings loaded from environment variables."""

from functools import lru_cache

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"


class Settings(BaseSettings):
    """Centralized runtime configuration for MediBot AI backend."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = Field(default="MediBot AI")
    app_tagline: str = Field(default="Your Intelligent Medical Assistant")
    app_version: str = Field(default="1.0.0")
    app_env: str = Field(default="development")

    gemini_api_key: str = Field(default="", repr=False)
    gemini_model: str = Field(default=DEFAULT_GEMINI_MODEL)

    cors_origins: str = Field(
        default="http://localhost:5173,http://127.0.0.1:5173"
    )

    request_timeout_seconds: float = Field(default=30.0, ge=1.0, le=120.0)
    gemini_max_retries: int = Field(default=2, ge=0, le=5)
    max_history_messages: int = Field(default=16, ge=0, le=50)
    max_message_length: int = Field(default=4000, ge=100, le=20000)
    max_request_body_bytes: int = Field(default=65536, ge=1024, le=1048576)
    rate_limit_requests: int = Field(default=20, ge=1, le=1000)
    rate_limit_window_seconds: int = Field(default=60, ge=1, le=3600)

    @field_validator("gemini_model", mode="before")
    @classmethod
    def _normalize_model(cls, value: object) -> str:
        if isinstance(value, str) and value.strip():
            return value.strip()
        return DEFAULT_GEMINI_MODEL

    @field_validator("gemini_api_key", mode="before")
    @classmethod
    def _strip_api_key(cls, value: object) -> str:
        if isinstance(value, str):
            return value.strip()
        return ""

    @property
    def is_ai_configured(self) -> bool:
        """Return True when a non-empty Gemini API key is configured."""
        return bool(self.gemini_api_key and self.gemini_api_key.strip())

    @property
    def allowed_origins(self) -> list[str]:
        """Parse and sanitize comma-separated CORS origins."""
        origins: list[str] = []
        for raw in self.cors_origins.split(","):
            origin = raw.strip().rstrip("/")
            if not origin or origin == "*":
                continue
            origins.append(origin)
        return origins


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached Settings instance."""
    return Settings()
