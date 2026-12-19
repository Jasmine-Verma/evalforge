import json
import time
import pytest
from app.providers.mock import MockProvider
from app.providers.base import ProviderRequest
from app.providers import get_provider, PROVIDER_REGISTRY


@pytest.fixture
def provider():
    return MockProvider()


@pytest.fixture
def req():
    return ProviderRequest(system_message=None, user_message="Hello, world!", model="mock-correct")


class TestMockProvider:
    def test_correct_model_returns_response(self, provider, req):
        result = provider.complete(req)
        assert result.error is None
        assert result.content
        assert result.provider == "mock"

    def test_failure_model_returns_error(self, provider, req):
        req.model = "mock-failure"
        result = provider.complete(req)
        assert result.error is not None
        assert result.content == ""

    def test_json_model_returns_valid_json(self, provider, req):
        req.model = "mock-json"
        result = provider.complete(req)
        parsed = json.loads(result.content)
        assert "answer" in parsed
        assert "confidence" in parsed

    def test_malformed_json_model(self, provider, req):
        req.model = "mock-malformed-json"
        result = provider.complete(req)
        with pytest.raises(json.JSONDecodeError):
            json.loads(result.content)

    def test_echo_model(self, provider, req):
        req.model = "mock-echo"
        result = provider.complete(req)
        assert result.content == req.user_message

    def test_token_counts_present(self, provider, req):
        result = provider.complete(req)
        assert result.input_tokens is not None
        assert result.output_tokens is not None
        assert result.total_tokens == result.input_tokens + result.output_tokens

    def test_latency_present(self, provider, req):
        result = provider.complete(req)
        assert result.latency_ms is not None
        assert result.latency_ms >= 0

    def test_delayed_model_takes_time(self, provider, req):
        req.model = "mock-delayed"
        start = time.time()
        result = provider.complete(req)
        elapsed = time.time() - start
        assert elapsed >= 0.15
        assert result.error is None

    def test_available_models(self, provider):
        models = provider.available_models
        assert "mock-correct" in models
        assert "mock-failure" in models
        assert "mock-echo" in models
        assert "mock-json" in models

    def test_incorrect_model_returns_wrong_answer(self, provider, req):
        req.model = "mock-incorrect"
        result = provider.complete(req)
        assert result.error is None
        assert "incorrect" in result.content.lower()


class TestProviderRegistry:
    def test_get_mock_provider(self):
        p = get_provider("mock")
        assert p.name == "mock"

    def test_get_unknown_provider_raises(self):
        with pytest.raises(ValueError, match="Unknown provider"):
            get_provider("nonexistent_provider_xyz")

    def test_registry_contains_mock(self):
        assert "mock" in PROVIDER_REGISTRY
