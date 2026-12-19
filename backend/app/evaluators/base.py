from abc import ABC, abstractmethod
from dataclasses import dataclass, field


@dataclass
class EvaluationInput:
    input: str
    expected_output: str | None
    actual_output: str | None
    reference_context: str | None = None
    expected_schema: dict | None = None
    metadata: dict = field(default_factory=dict)


@dataclass
class EvaluatorResult:
    evaluator_type: str
    score: float          # 0.0 to 1.0
    passed: bool
    reasoning: str | None = None
    metadata: dict = field(default_factory=dict)


class BaseEvaluator(ABC):
    evaluator_type: str = ""

    @abstractmethod
    def evaluate(self, input_data: EvaluationInput, config: dict) -> EvaluatorResult:
        pass
