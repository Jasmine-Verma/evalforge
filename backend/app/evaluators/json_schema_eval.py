import json
import jsonschema
from app.evaluators.base import BaseEvaluator, EvaluationInput, EvaluatorResult


class JSONSchemaEvaluator(BaseEvaluator):
    evaluator_type = "json_schema"

    def evaluate(self, input_data: EvaluationInput, config: dict) -> EvaluatorResult:
        schema = config.get("schema") or input_data.expected_schema

        if not schema:
            return EvaluatorResult(
                evaluator_type=self.evaluator_type,
                score=0.0,
                passed=False,
                reasoning="No JSON schema provided.",
            )

        actual = input_data.actual_output or ""
        try:
            parsed = json.loads(actual)
        except json.JSONDecodeError as e:
            return EvaluatorResult(
                evaluator_type=self.evaluator_type,
                score=0.0,
                passed=False,
                reasoning=f"Output is not valid JSON: {e}",
            )

        try:
            jsonschema.validate(instance=parsed, schema=schema)
            return EvaluatorResult(
                evaluator_type=self.evaluator_type,
                score=1.0,
                passed=True,
                reasoning="Output matches the JSON schema.",
            )
        except jsonschema.ValidationError as e:
            return EvaluatorResult(
                evaluator_type=self.evaluator_type,
                score=0.0,
                passed=False,
                reasoning=f"Schema validation failed: {e.message}",
                metadata={"path": list(e.path)},
            )
