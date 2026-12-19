from app.providers.base import BaseProvider, ProviderRequest, ProviderResponse
from app.providers.mock import MockProvider

PROVIDER_REGISTRY: dict[str, BaseProvider] = {
    "mock": MockProvider(),
}


def get_provider(name: str) -> BaseProvider:
    provider = PROVIDER_REGISTRY.get(name)
    if provider is None:
        raise ValueError(f"Unknown provider: '{name}'. Available: {list(PROVIDER_REGISTRY.keys())}")
    return provider
