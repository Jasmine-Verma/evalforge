import time
import json
from app.providers.base import BaseProvider, ProviderRequest, ProviderResponse


class MockProvider(BaseProvider):
    """
    Deterministic mock LLM provider for testing.

    Model name controls behaviour:
      mock-correct       — echoes a prefixed version of the input
      mock-incorrect     — returns a wrong answer
      mock-json          — returns valid JSON
      mock-malformed-json — returns broken JSON
      mock-delayed       — simulates a 200 ms network delay
      mock-failure       — simulates a provider API error
      mock-echo          — echoes the user message verbatim
    """

    name = "mock"

    _RESPONSES = {
        "mock-correct": lambda req: f"CORRECT: {req.user_message[:50]}",
        "mock-incorrect": lambda req: "This is an intentionally incorrect response.",
        "mock-json": lambda req: json.dumps({"answer": req.user_message[:30], "confidence": 0.9}),
        "mock-malformed-json": lambda req: '{"answer": "broken",',
        "mock-echo": lambda req: req.user_message,
    }

    @property
    def available_models(self) -> list[str]:
        return [
            "mock-correct",
            "mock-incorrect",
            "mock-json",
            "mock-malformed-json",
            "mock-delayed",
            "mock-failure",
            "mock-echo",
        ]

    def complete(self, request: ProviderRequest) -> ProviderResponse:
        start = time.time()

        if request.model == "mock-failure":
            return ProviderResponse(
                content="",
                model=request.model,
                provider=self.name,
                error="Simulated provider failure",
                latency_ms=(time.time() - start) * 1000,
                raw_response={},
            )

        if request.model == "mock-delayed":
            time.sleep(0.2)
            content = f"Delayed response to: {request.user_message[:30]}"
        else:
            fn = self._RESPONSES.get(request.model, lambda r: f"Mock response for model {r.model}")
            content = fn(request)

        latency_ms = (time.time() - start) * 1000
        input_tokens = len(request.user_message.split())
        output_tokens = len(content.split())

        return ProviderResponse(
            content=content,
            model=request.model,
            provider=self.name,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            total_tokens=input_tokens + output_tokens,
            latency_ms=latency_ms,
            raw_response={"mock": True, "model": request.model},
        )
