import time
import httpx
from app.providers.base import BaseProvider, ProviderRequest, ProviderResponse


class OllamaProvider(BaseProvider):
    """
    Ollama runs LLMs locally — completely free, no API key, no account.
    Install: brew install ollama
    Start:   ollama serve
    Models:  ollama pull llama3.2 (3B, fast) or ollama pull llama3.1 (8B, smarter)
    """

    name = "ollama"
    BASE_URL = "http://localhost:11434"

    @property
    def available_models(self) -> list[str]:
        try:
            resp = httpx.get(f"{self.BASE_URL}/api/tags", timeout=3.0)
            if resp.status_code == 200:
                models = [m["name"] for m in resp.json().get("models", [])]
                return models if models else ["llama3.2", "llama3.1", "mistral", "gemma2"]
        except Exception:
            pass
        return ["llama3.2", "llama3.1", "mistral", "gemma2"]

    def complete(self, request: ProviderRequest) -> ProviderResponse:
        start = time.time()
        try:
            messages = []
            if request.system_message:
                messages.append({"role": "system", "content": request.system_message})
            messages.append({"role": "user", "content": request.user_message})

            resp = httpx.post(
                f"{self.BASE_URL}/api/chat",
                json={
                    "model": request.model,
                    "messages": messages,
                    "stream": False,
                    "options": {
                        "temperature": request.temperature,
                        "num_predict": request.max_tokens,
                    },
                },
                timeout=120.0,
            )
            resp.raise_for_status()
            data = resp.json()
            latency_ms = (time.time() - start) * 1000
            content = data.get("message", {}).get("content", "")

            return ProviderResponse(
                content=content,
                model=request.model,
                provider=self.name,
                input_tokens=data.get("prompt_eval_count"),
                output_tokens=data.get("eval_count"),
                total_tokens=(data.get("prompt_eval_count") or 0) + (data.get("eval_count") or 0),
                latency_ms=latency_ms,
                raw_response={"done": data.get("done"), "model": data.get("model")},
            )
        except httpx.ConnectError:
            return ProviderResponse(
                content="", model=request.model, provider=self.name,
                error="Ollama is not running. Start it with: ollama serve",
                latency_ms=(time.time() - start) * 1000, raw_response={},
            )
        except Exception as e:
            return ProviderResponse(
                content="", model=request.model, provider=self.name,
                error=str(e),
                latency_ms=(time.time() - start) * 1000, raw_response={},
            )
