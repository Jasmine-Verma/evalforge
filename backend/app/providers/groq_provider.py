import time
from app.providers.base import BaseProvider, ProviderRequest, ProviderResponse


class GroqProvider(BaseProvider):
    """
    Groq uses the OpenAI-compatible API — completely free tier available.
    Get a free API key at console.groq.com (no credit card required).
    """

    name = "groq"

    MODELS = [
        "llama-3.3-70b-versatile",
        "llama-3.1-8b-instant",
        "llama3-70b-8192",
        "llama3-8b-8192",
        "mixtral-8x7b-32768",
        "gemma2-9b-it",
    ]

    @property
    def available_models(self) -> list[str]:
        return self.MODELS

    def complete(self, request: ProviderRequest) -> ProviderResponse:
        try:
            from openai import OpenAI
        except ImportError:
            return ProviderResponse(content="", model=request.model, provider=self.name, error="openai package not installed")

        from app.config import get_settings
        api_key = get_settings().groq_api_key
        if not api_key:
            return ProviderResponse(content="", model=request.model, provider=self.name, error="GROQ_API_KEY not configured in backend .env")

        client = OpenAI(api_key=api_key, base_url="https://api.groq.com/openai/v1")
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
        except Exception as e:
            return ProviderResponse(
                content="",
                model=request.model,
                provider=self.name,
                error=str(e),
                latency_ms=(time.time() - start) * 1000,
                raw_response={},
            )
