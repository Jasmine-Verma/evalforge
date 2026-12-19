from abc import ABC, abstractmethod
from dataclasses import dataclass, field


@dataclass
class ProviderRequest:
    system_message: str | None
    user_message: str
    model: str
    temperature: float = 0.7
    max_tokens: int = 1024
    extra_params: dict = field(default_factory=dict)


@dataclass
class ProviderResponse:
    content: str
    model: str
    provider: str
    input_tokens: int | None = None
    output_tokens: int | None = None
    total_tokens: int | None = None
    latency_ms: float | None = None
    raw_response: dict = field(default_factory=dict)
    error: str | None = None


class BaseProvider(ABC):
    name: str = ""

    @abstractmethod
    def complete(self, request: ProviderRequest) -> ProviderResponse:
        pass

    @property
    @abstractmethod
    def available_models(self) -> list[str]:
        pass
