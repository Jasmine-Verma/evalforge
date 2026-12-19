from app.providers.base import BaseProvider, ProviderRequest, ProviderResponse
from app.providers.mock import MockProvider
from app.providers.anthropic_provider import AnthropicProvider
from app.providers.openai_provider import OpenAIProvider
from app.providers.ollama_provider import OllamaProvider

PROVIDER_REGISTRY: dict[str, BaseProvider] = {
    "mock": MockProvider(),
    "ollama": OllamaProvider(),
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
    import httpx
    s = get_settings()

    ollama_running = False
    try:
        httpx.get("http://localhost:11434/api/tags", timeout=2.0)
        ollama_running = True
    except Exception:
        pass

    return {
        "mock": {"available": True, "configured": True, "models": MockProvider().available_models},
        "ollama": {
            "available": True,
            "configured": ollama_running,
            "models": OllamaProvider().available_models,
            "note": "No API key needed. Run: ollama serve",
        },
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
