import time
from app.providers.base import BaseProvider, ProviderRequest, ProviderResponse


class AnthropicProvider(BaseProvider):
    name = "anthropic"

    MODELS = [
        "claude-sonnet-5-5",
        "claude-opus-5-5",
        "claude-haiku-5-5",
        "claude-3-5-sonnet-20241022",
        "claude-3-5-haiku-20241022",
        "claude-3-opus-20240229",
    ]

    @property
    def available_models(self) -> list[str]:
        return self.MODELS

    def complete(self, request: ProviderRequest) -> ProviderResponse:
        try:
            import anthropic as sdk
        except ImportError:
            return ProviderResponse(content="", model=request.model, provider=self.name, error="anthropic package not installed")

        from app.config import get_settings
        api_key = get_settings().anthropic_api_key
        if not api_key:
            return ProviderResponse(content="", model=request.model, provider=self.name, error="ANTHROPIC_API_KEY not configured in backend .env")

        client = sdk.Anthropic(api_key=api_key)
        start = time.time()

        try:
            kwargs = dict(
                model=request.model,
                max_tokens=request.max_tokens,
                messages=[{"role": "user", "content": request.user_message}],
            )
            if request.system_message:
                kwargs["system"] = request.system_message

            response = client.messages.create(**kwargs)
            latency_ms = (time.time() - start) * 1000
            content = response.content[0].text if response.content else ""

            return ProviderResponse(
                content=content,
                model=request.model,
                provider=self.name,
                input_tokens=response.usage.input_tokens,
                output_tokens=response.usage.output_tokens,
                total_tokens=response.usage.input_tokens + response.usage.output_tokens,
                latency_ms=latency_ms,
                raw_response={
                    "id": response.id,
                    "model": response.model,
                    "stop_reason": response.stop_reason,
                },
            )
        except sdk.APIStatusError as e:
            return ProviderResponse(
                content="",
                model=request.model,
                provider=self.name,
                error=f"Anthropic API error {e.status_code}: {e.message}",
                latency_ms=(time.time() - start) * 1000,
                raw_response={},
            )
        except Exception as e:
            return ProviderResponse(
                content="",
                model=request.model,
                provider=self.name,
                error=str(e),
                latency_ms=(time.time() - start) * 1000,
                raw_response={},
            )
