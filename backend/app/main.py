"""FastAPI application entrypoint for MediBot AI backend."""

import logging
import time

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import api_router
from app.config import Settings, get_settings
from app.core.security import (
    InMemoryRateLimiter,
    RequestSizeLimitMiddleware,
    SecurityHeadersMiddleware,
)
from app.services.gemini_service import GeminiService

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("medibot.http")


def create_app(custom_settings: Settings | None = None) -> FastAPI:
    """Create and configure the MediBot AI FastAPI application."""
    settings = custom_settings or get_settings()

    application = FastAPI(
        title=settings.app_name,
        description=(
            "MediBot AI — Educational Medical Information Assistant Backend API. "
            "Provides precautionary safety screening and Google Gemini integration."
        ),
        version=settings.app_version,
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
    )

    # Override dependency when custom settings are provided (e.g., in tests)
    if custom_settings is not None:
        application.dependency_overrides[get_settings] = lambda: custom_settings

    application.state.settings = settings
    application.state.gemini_service = GeminiService(settings)
    application.state.rate_limiter = InMemoryRateLimiter(
        max_requests=settings.rate_limit_requests,
        window_seconds=settings.rate_limit_window_seconds,
    )

    # Strict CORS (no wildcard credentials)
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Accept", "X-Request-ID"],
        max_age=600,
    )

    application.add_middleware(SecurityHeadersMiddleware)
    application.add_middleware(
        RequestSizeLimitMiddleware,
        max_body_bytes=settings.max_request_body_bytes,
    )

    @application.middleware("http")
    async def safe_access_logging(request: Request, call_next):
        """Log HTTP method, path, status, and latency without any health payloads."""
        start = time.perf_counter()
        response = await call_next(request)
        elapsed_ms = (time.perf_counter() - start) * 1000
        logger.info(
            "%s %s -> %d (%.1fms)",
            request.method,
            request.url.path,
            response.status_code,
            elapsed_ms,
        )
        return response

    @application.exception_handler(HTTPException)
    async def http_exception_handler(_request: Request, exc: HTTPException):
        if isinstance(exc.detail, dict):
            content = {
                "error": exc.detail.get("error", f"http_{exc.status_code}"),
                "message": exc.detail.get("message", "Request could not be completed."),
            }
        else:
            content = {
                "error": f"http_{exc.status_code}",
                "message": str(exc.detail) if exc.detail else "Request failed.",
            }
        return JSONResponse(
            status_code=exc.status_code,
            content=content,
            headers=exc.headers,
        )

    @application.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        _request: Request, exc: RequestValidationError
    ):
        first_error = exc.errors()[0] if exc.errors() else None
        msg = "Invalid request payload."
        if first_error and isinstance(first_error.get("msg"), str):
            msg = first_error["msg"]
        return JSONResponse(
            status_code=422,
            content={
                "error": "validation_error",
                "message": msg,
            },
        )

    @application.exception_handler(Exception)
    async def unhandled_exception_handler(_request: Request, _exc: Exception):
        logger.exception("Unhandled server exception")
        return JSONResponse(
            status_code=500,
            content={
                "error": "internal_server_error",
                "message": "An unexpected server error occurred. Please try again later.",
            },
        )

    @application.get("/", tags=["System"], include_in_schema=False)
    async def root():
        return {
            "service": settings.app_name,
            "tagline": settings.app_tagline,
            "version": settings.app_version,
            "health": "/api/health",
            "docs": "/docs",
        }

    application.include_router(api_router)
    return application


app = create_app()
