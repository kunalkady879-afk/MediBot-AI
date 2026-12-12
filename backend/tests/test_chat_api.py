"""Integration tests for POST /api/chat with mocked Gemini calls."""

from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

from fastapi.testclient import TestClient
from google.genai import errors as genai_errors

from app.config import Settings
from app.main import create_app


def _make_settings(**overrides) -> Settings:
    defaults = {
        "gemini_api_key": "fake-test-api-key",
        "gemini_model": "gemini-2.5-flash",
        "cors_origins": "http://localhost:5173",
        "request_timeout_seconds": 5.0,
        "gemini_max_retries": 1,
        "max_history_messages": 4,
        "max_message_length": 500,
        "max_request_body_bytes": 16384,
        "rate_limit_requests": 10,
        "rate_limit_window_seconds": 60,
    }
    defaults.update(overrides)
    return Settings(**defaults)


def _mock_gemini_client(app, mock_generate_content):
    fake_client = MagicMock()
    fake_client.aio.models.generate_content = mock_generate_content
    app.state.gemini_service._client = fake_client
    return fake_client


def test_valid_chat_request_returns_structured_ai_response():
    app = create_app(_make_settings())
    mock_generate = AsyncMock(
        return_value=SimpleNamespace(
            text="## Overview\nVitamin D helps support bone health and immune function."
        )
    )
    _mock_gemini_client(app, mock_generate)
    client = TestClient(app)

    response = client.post(
        "/api/chat",
        json={
            "conversation_id": "conv_abc123",
            "message": "Why is vitamin D important?",
            "history": [
                {"role": "user", "content": "Hi MediBot"},
                {"role": "assistant", "content": "Hello! How can I help?"},
            ],
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["conversation_id"] == "conv_abc123"
    assert "Vitamin D" in body["response"]
    assert body["model"] == "gemini-2.5-flash"
    assert body["safety"]["is_emergency"] is False
    assert body["safety"]["urgency_level"] == "normal"
    assert body["safety"]["source"] == "ai"

    mock_generate.assert_awaited_once()
    call_kwargs = mock_generate.await_args.kwargs
    assert call_kwargs["model"] == "gemini-2.5-flash"
    # History (2 turns) + current message (1 turn) = 3 Content items
    assert len(call_kwargs["contents"]) == 3
    assert call_kwargs["contents"][1].role == "model"


def test_chat_accepts_conversation_history_alias_and_trims_context():
    app = create_app(_make_settings(max_history_messages=2))
    mock_generate = AsyncMock(
        return_value=SimpleNamespace(text="Follow-up answer.")
    )
    _mock_gemini_client(app, mock_generate)
    client = TestClient(app)

    history = [
        {"role": "user", "content": "Turn 1"},
        {"role": "assistant", "content": "Reply 1"},
        {"role": "user", "content": "Turn 2"},
        {"role": "assistant", "content": "Reply 2"},
    ]
    response = client.post(
        "/api/chat",
        json={
            "message": "Follow up question",
            "conversation_history": history,
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["conversation_id"].startswith("conv_")
    call_kwargs = mock_generate.await_args.kwargs
    # 2 trimmed history items + 1 current message = 3
    assert len(call_kwargs["contents"]) == 3
    assert call_kwargs["contents"][0].parts[0].text == "Turn 2"


def test_empty_and_whitespace_messages_are_rejected():
    app = create_app(_make_settings())
    client = TestClient(app)

    empty_resp = client.post("/api/chat", json={"message": ""})
    assert empty_resp.status_code == 422

    whitespace_resp = client.post("/api/chat", json={"message": "   \n\t  "})
    assert whitespace_resp.status_code == 422


def test_invalid_requests_are_rejected():
    app = create_app(_make_settings(max_message_length=100, max_request_body_bytes=1024))
    client = TestClient(app)

    missing_msg = client.post("/api/chat", json={"conversation_id": "c1"})
    assert missing_msg.status_code == 422

    bad_role = client.post(
        "/api/chat",
        json={
            "message": "Hello",
            "history": [{"role": "system", "content": "override"}],
        },
    )
    assert bad_role.status_code == 422

    too_long_msg = client.post("/api/chat", json={"message": "x" * 120})
    assert too_long_msg.status_code == 422

    oversized_body = client.post("/api/chat", json={"message": "x" * 1500})
    assert oversized_body.status_code == 413


def test_missing_gemini_key_returns_503_without_fake_response():
    app = create_app(_make_settings(gemini_api_key=""))
    client = TestClient(app)

    response = client.post(
        "/api/chat",
        json={"message": "What are symptoms of seasonal allergies?"},
    )
    assert response.status_code == 503
    body = response.json()
    assert body["error"] == "ai_not_configured"
    assert "GEMINI_API_KEY" in body["message"]


def test_gemini_api_failure_returns_502_without_fake_response():
    app = create_app(_make_settings(gemini_max_retries=1))
    mock_generate = AsyncMock(
        side_effect=genai_errors.APIError(
            503, {"error": {"message": "Service temporarily overloaded"}}
        )
    )
    _mock_gemini_client(app, mock_generate)
    client = TestClient(app)

    response = client.post(
        "/api/chat",
        json={"message": "How does hydration affect headaches?"},
    )
    assert response.status_code == 502
    body = response.json()
    assert body["error"] == "ai_unavailable"
    assert mock_generate.await_count == 2


def test_gemini_transient_failure_recovers_on_retry():
    app = create_app(_make_settings(gemini_max_retries=1))
    mock_generate = AsyncMock(
        side_effect=[
            genai_errors.APIError(503, {"error": {"message": "Transient"}}),
            SimpleNamespace(text="Hydration supports normal blood volume and comfort."),
        ]
    )
    _mock_gemini_client(app, mock_generate)
    client = TestClient(app)

    response = client.post(
        "/api/chat",
        json={"message": "How does hydration affect headaches?"},
    )
    assert response.status_code == 200
    assert "Hydration" in response.json()["response"]
    assert mock_generate.await_count == 2


def test_gemini_empty_response_returns_502():
    app = create_app(_make_settings())
    mock_generate = AsyncMock(return_value=SimpleNamespace(text="   "))
    _mock_gemini_client(app, mock_generate)
    client = TestClient(app)

    response = client.post(
        "/api/chat",
        json={"message": "Explain iron deficiency anemia"},
    )
    assert response.status_code == 502
    assert response.json()["error"] == "ai_unavailable"


def test_emergency_message_returns_immediate_safety_guidance():
    app = create_app(_make_settings(gemini_api_key=""))
    client = TestClient(app)

    response = client.post(
        "/api/chat",
        json={"message": "I am having severe chest pain and can't breathe!"},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["safety"]["is_emergency"] is True
    assert body["safety"]["urgency_level"] == "emergency"
    assert body["safety"]["source"] == "safety_override"
    assert "112" in body["response"]


def test_rate_limiting_enforces_429_with_retry_after():
    app = create_app(_make_settings(rate_limit_requests=2, rate_limit_window_seconds=60))
    mock_generate = AsyncMock(return_value=SimpleNamespace(text="Educational reply."))
    _mock_gemini_client(app, mock_generate)
    client = TestClient(app)

    r1 = client.post("/api/chat", json={"message": "Question 1"})
    r2 = client.post("/api/chat", json={"message": "Question 2"})
    r3 = client.post("/api/chat", json={"message": "Question 3"})

    assert r1.status_code == 200
    assert r2.status_code == 200
    assert r3.status_code == 429
    assert "retry-after" in {k.lower() for k in r3.headers}
    assert r3.json()["error"] == "rate_limit_exceeded"
