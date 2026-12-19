from app.evaluators.base import BaseEvaluator, EvaluationInput, EvaluatorResult


class ContainsEvaluator(BaseEvaluator):
    evaluator_type = "contains"

    def evaluate(self, input_data: EvaluationInput, config: dict) -> EvaluatorResult:
        keywords: list[str] = config.get("keywords", [])
        require_all: bool = config.get("require_all", True)
        case_sensitive: bool = config.get("case_sensitive", False)

        if not keywords:
            return EvaluatorResult(
                evaluator_type=self.evaluator_type,
                score=0.0,
                passed=False,
                reasoning="No keywords configured for contains evaluation.",
            )

        actual = input_data.actual_output or ""
        if not case_sensitive:
            actual = actual.lower()
            keywords = [k.lower() for k in keywords]

        found = [k for k in keywords if k in actual]
        missing = [k for k in keywords if k not in actual]

        if require_all:
            passed = len(missing) == 0
        else:
            passed = len(found) > 0

        score = len(found) / len(keywords)
        reasoning = f"Found: {found}. Missing: {missing}." if missing else f"All keywords found: {found}."
        return EvaluatorResult(
            evaluator_type=self.evaluator_type,
            score=score,
            passed=passed,
            reasoning=reasoning,
            metadata={"found": found, "missing": missing},
        )
