from app.evaluators.base import BaseEvaluator, EvaluationInput, EvaluatorResult


class ExactMatchEvaluator(BaseEvaluator):
    evaluator_type = "exact_match"

    def evaluate(self, input_data: EvaluationInput, config: dict) -> EvaluatorResult:
        if input_data.expected_output is None:
            return EvaluatorResult(
                evaluator_type=self.evaluator_type,
                score=0.0,
                passed=False,
                reasoning="No expected output provided for exact match evaluation.",
            )

        case_sensitive = config.get("case_sensitive", True)
        strip_whitespace = config.get("strip_whitespace", True)

        expected = input_data.expected_output
        actual = input_data.actual_output or ""

        if strip_whitespace:
            expected = expected.strip()
            actual = actual.strip()

        if not case_sensitive:
            expected = expected.lower()
            actual = actual.lower()

        passed = expected == actual
        return EvaluatorResult(
            evaluator_type=self.evaluator_type,
            score=1.0 if passed else 0.0,
            passed=passed,
            reasoning="Exact match." if passed else f"Expected: {input_data.expected_output!r}, got: {input_data.actual_output!r}",
        )
