from app.evaluators.base import BaseEvaluator, EvaluationInput, EvaluatorResult
from app.evaluators.exact_match import ExactMatchEvaluator
from app.evaluators.contains import ContainsEvaluator
from app.evaluators.regex_eval import RegexEvaluator
from app.evaluators.json_schema_eval import JSONSchemaEvaluator

EVALUATOR_REGISTRY: dict[str, BaseEvaluator] = {
    "exact_match": ExactMatchEvaluator(),
    "contains": ContainsEvaluator(),
    "regex": RegexEvaluator(),
    "json_schema": JSONSchemaEvaluator(),
}


def get_evaluator(evaluator_type: str) -> BaseEvaluator:
    ev = EVALUATOR_REGISTRY.get(evaluator_type)
    if ev is None:
        raise ValueError(f"Unknown evaluator: '{evaluator_type}'. Available: {list(EVALUATOR_REGISTRY.keys())}")
    return ev
