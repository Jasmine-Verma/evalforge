from app.providers.base import BaseProvider, ProviderRequest, ProviderResponse
from app.providers.mock import MockProvider
from app.providers.anthropic_provider import AnthropicProvider
from app.providers.openai_provider import OpenAIProvider

PROVIDER_REGISTRY: dict[str, BaseProvider] = {
    "mock": MockProvider(),
    "anthropic": AnthropicProvider(),
    "openai": OpenAIProvider(),
}


def get_provider(name: str) -> BaseProvider:
    provider = PROVIDER_REGISTRY.get(name)
    if provider is None:
        raise ValueError(f"Unknown provider: '{name}'. Available: {list(PROVIDER_REGISTRY.keys())}")
    return provider


def get_provider_status() -> dict:
    from app.config import get_settings
    s = get_settings()
    return {
        "mock": {"available": True, "configured": True, "models": MockProvider().available_models},
        "anthropic": {
            "available": True,
            "configured": bool(s.anthropic_api_key),
            "models": AnthropicProvider().available_models,
        },
        "openai": {
            "available": True,
            "configured": bool(s.openai_api_key),
            "models": OpenAIProvider().available_models,
        },
    }
