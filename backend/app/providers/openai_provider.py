import time
from app.providers.base import BaseProvider, ProviderRequest, ProviderResponse


class OpenAIProvider(BaseProvider):
    name = "openai"

    MODELS = [
        "gpt-4o",
        "gpt-4o-mini",
        "gpt-4-turbo",
        "gpt-3.5-turbo",
    ]

    @property
    def available_models(self) -> list[str]:
        return self.MODELS

    def complete(self, request: ProviderRequest) -> ProviderResponse:
        try:
            import openai as sdk
        except ImportError:
            return ProviderResponse(content="", model=request.model, provider=self.name, error="openai package not installed")

        from app.config import get_settings
        api_key = get_settings().openai_api_key
        if not api_key:
            return ProviderResponse(content="", model=request.model, provider=self.name, error="OPENAI_API_KEY not configured in backend .env")

        client = sdk.OpenAI(api_key=api_key)
        start = time.time()

        try:
            messages = []
            if request.system_message:
                messages.append({"role": "system", "content": request.system_message})
            messages.append({"role": "user", "content": request.user_message})

            response = client.chat.completions.create(
                model=request.model,
                messages=messages,
                temperature=request.temperature,
                max_tokens=request.max_tokens,
            )
            latency_ms = (time.time() - start) * 1000
            content = response.choices[0].message.content or ""

            return ProviderResponse(
                content=content,
                model=request.model,
                provider=self.name,
                input_tokens=response.usage.prompt_tokens if response.usage else None,
                output_tokens=response.usage.completion_tokens if response.usage else None,
                total_tokens=response.usage.total_tokens if response.usage else None,
                latency_ms=latency_ms,
                raw_response={
                    "id": response.id,
                    "model": response.model,
                    "finish_reason": response.choices[0].finish_reason,
                },
            )
        except sdk.APIStatusError as e:
            return ProviderResponse(
                content="",
                model=request.model,
                provider=self.name,
                error=f"OpenAI API error {e.status_code}: {e.message}",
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
