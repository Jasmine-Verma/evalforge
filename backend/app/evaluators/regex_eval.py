import re
from app.evaluators.base import BaseEvaluator, EvaluationInput, EvaluatorResult


class RegexEvaluator(BaseEvaluator):
    evaluator_type = "regex"

    def evaluate(self, input_data: EvaluationInput, config: dict) -> EvaluatorResult:
        pattern: str | None = config.get("pattern")
        if not pattern:
            return EvaluatorResult(
                evaluator_type=self.evaluator_type,
                score=0.0,
                passed=False,
                reasoning="No regex pattern configured.",
            )

        flags = re.IGNORECASE if not config.get("case_sensitive", True) else 0
        actual = input_data.actual_output or ""

        try:
            match = re.search(pattern, actual, flags)
            passed = match is not None
            return EvaluatorResult(
                evaluator_type=self.evaluator_type,
                score=1.0 if passed else 0.0,
                passed=passed,
                reasoning=f"Pattern {pattern!r} {'matched' if passed else 'did not match'}.",
                metadata={"match": match.group(0) if match else None},
            )
        except re.error as e:
            return EvaluatorResult(
                evaluator_type=self.evaluator_type,
                score=0.0,
                passed=False,
                reasoning=f"Invalid regex pattern: {e}",
            )
