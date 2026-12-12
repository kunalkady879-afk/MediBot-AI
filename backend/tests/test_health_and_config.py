"""Tests for health, public config, OpenAPI docs, and CORS policies."""

from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


def _make_settings(**overrides) -> Settings:
    defaults = {
        "gemini_api_key": "",
        "gemini_model": "gemini-2.5-flash",
        "cors_origins": "http://localhost:5173,https://example-user.github.io",
        "rate_limit_requests": 20,
        "rate_limit_window_seconds": 60,
    }
    defaults.update(overrides)
    return Settings(**defaults)


def test_health_endpoint_reports_unconfigured_key():
    app = create_app(_make_settings(gemini_api_key=""))
    client = TestClient(app)

    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["service"] == "MediBot AI"
    assert body["ai_configured"] is False
    assert "timestamp" in body


def test_health_endpoint_reports_configured_key_without_exposing_secret():
    secret = "test-secret-gemini-key-do-not-expose"
    app = create_app(_make_settings(gemini_api_key=secret))
    client = TestClient(app)

    health = client.get("/api/health").json()
    assert health["ai_configured"] is True

    config_resp = client.get("/api/config")
    assert config_resp.status_code == 200
    config_body = config_resp.json()
    assert config_body["ai_configured"] is True
    assert config_body["model"] == "gemini-2.5-flash"
    assert "disclaimer" in config_body
    assert secret not in config_resp.text


def test_docs_endpoint_available():
    app = create_app(_make_settings())
    client = TestClient(app)

    docs = client.get("/docs")
    assert docs.status_code == 200
    assert "Swagger UI" in docs.text


def test_cors_allows_configured_origin_and_blocks_unknown_origin():
    app = create_app(_make_settings())
    client = TestClient(app)

    allowed_preflight = client.options(
        "/api/chat",
        headers={
            "Origin": "https://example-user.github.io",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert allowed_preflight.status_code == 200
    assert (
        allowed_preflight.headers.get("access-control-allow-origin")
        == "https://example-user.github.io"
    )

    blocked_preflight = client.options(
        "/api/chat",
        headers={
            "Origin": "https://untrusted.example.com",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert blocked_preflight.headers.get("access-control-allow-origin") is None
