import pytest
from app.evaluators.base import EvaluationInput
from app.evaluators.exact_match import ExactMatchEvaluator
from app.evaluators.contains import ContainsEvaluator
from app.evaluators.regex_eval import RegexEvaluator
from app.evaluators.json_schema_eval import JSONSchemaEvaluator


class TestExactMatch:
    def test_pass(self):
        inp = EvaluationInput(input="q", expected_output="4", actual_output="4")
        result = ExactMatchEvaluator().evaluate(inp, {})
        assert result.passed is True
        assert result.score == 1.0

    def test_fail(self):
        inp = EvaluationInput(input="q", expected_output="4", actual_output="five")
        result = ExactMatchEvaluator().evaluate(inp, {})
        assert result.passed is False
        assert result.score == 0.0

    def test_case_insensitive(self):
        inp = EvaluationInput(input="q", expected_output="Paris", actual_output="paris")
        result = ExactMatchEvaluator().evaluate(inp, {"case_sensitive": False})
        assert result.passed is True

    def test_no_expected(self):
        inp = EvaluationInput(input="q", expected_output=None, actual_output="anything")
        result = ExactMatchEvaluator().evaluate(inp, {})
        assert result.passed is False

    def test_whitespace_stripped(self):
        inp = EvaluationInput(input="q", expected_output="  hello  ", actual_output="hello")
        result = ExactMatchEvaluator().evaluate(inp, {"strip_whitespace": True})
        assert result.passed is True

    def test_no_strip_whitespace(self):
        inp = EvaluationInput(input="q", expected_output="  hello  ", actual_output="hello")
        result = ExactMatchEvaluator().evaluate(inp, {"strip_whitespace": False})
        assert result.passed is False


class TestContains:
    def test_all_keywords_present(self):
        inp = EvaluationInput(input="q", expected_output=None, actual_output="The capital of France is Paris.")
        result = ContainsEvaluator().evaluate(inp, {"keywords": ["Paris", "France"], "require_all": True})
        assert result.passed is True
        assert result.score == 1.0

    def test_missing_keyword(self):
        inp = EvaluationInput(input="q", expected_output=None, actual_output="The capital is Paris.")
        result = ContainsEvaluator().evaluate(inp, {"keywords": ["Paris", "France"], "require_all": True})
        assert result.passed is False
        assert result.score == 0.5

    def test_any_keyword_passes(self):
        inp = EvaluationInput(input="q", expected_output=None, actual_output="Paris is beautiful.")
        result = ContainsEvaluator().evaluate(inp, {"keywords": ["Paris", "France"], "require_all": False})
        assert result.passed is True

    def test_no_keywords_config(self):
        inp = EvaluationInput(input="q", expected_output=None, actual_output="anything")
        result = ContainsEvaluator().evaluate(inp, {})
        assert result.passed is False

    def test_case_insensitive_by_default(self):
        inp = EvaluationInput(input="q", expected_output=None, actual_output="PARIS is great")
        result = ContainsEvaluator().evaluate(inp, {"keywords": ["paris"]})
        assert result.passed is True


class TestRegex:
    def test_match(self):
        inp = EvaluationInput(input="q", expected_output=None, actual_output="Order #12345 confirmed")
        result = RegexEvaluator().evaluate(inp, {"pattern": r"Order #\d+"})
        assert result.passed is True

    def test_no_match(self):
        inp = EvaluationInput(input="q", expected_output=None, actual_output="No order here")
        result = RegexEvaluator().evaluate(inp, {"pattern": r"Order #\d+"})
        assert result.passed is False

    def test_invalid_pattern(self):
        inp = EvaluationInput(input="q", expected_output=None, actual_output="anything")
        result = RegexEvaluator().evaluate(inp, {"pattern": r"[invalid"})
        assert result.passed is False
        assert "Invalid regex" in result.reasoning

    def test_no_pattern(self):
        inp = EvaluationInput(input="q", expected_output=None, actual_output="anything")
        result = RegexEvaluator().evaluate(inp, {})
        assert result.passed is False

    def test_match_captures_group(self):
        inp = EvaluationInput(input="q", expected_output=None, actual_output="ID: ABC-999")
        result = RegexEvaluator().evaluate(inp, {"pattern": r"[A-Z]+-\d+"})
        assert result.passed is True
        assert result.metadata.get("match") == "ABC-999"


class TestJSONSchema:
    SCHEMA = {
        "type": "object",
        "properties": {
            "name": {"type": "string"},
            "age": {"type": "integer"},
        },
        "required": ["name", "age"],
    }

    def test_valid_json(self):
        inp = EvaluationInput(input="q", expected_output=None, actual_output='{"name": "Alice", "age": 30}')
        result = JSONSchemaEvaluator().evaluate(inp, {"schema": self.SCHEMA})
        assert result.passed is True
        assert result.score == 1.0

    def test_missing_field(self):
        inp = EvaluationInput(input="q", expected_output=None, actual_output='{"name": "Alice"}')
        result = JSONSchemaEvaluator().evaluate(inp, {"schema": self.SCHEMA})
        assert result.passed is False

    def test_wrong_type(self):
        inp = EvaluationInput(input="q", expected_output=None, actual_output='{"name": "Alice", "age": "thirty"}')
        result = JSONSchemaEvaluator().evaluate(inp, {"schema": self.SCHEMA})
        assert result.passed is False

    def test_invalid_json(self):
        inp = EvaluationInput(input="q", expected_output=None, actual_output='{"broken":')
        result = JSONSchemaEvaluator().evaluate(inp, {"schema": self.SCHEMA})
        assert result.passed is False
        assert "not valid JSON" in result.reasoning

    def test_no_schema(self):
        inp = EvaluationInput(input="q", expected_output=None, actual_output='{}')
        result = JSONSchemaEvaluator().evaluate(inp, {})
        assert result.passed is False

    def test_uses_expected_schema_from_input(self):
        inp = EvaluationInput(
            input="q",
            expected_output=None,
            actual_output='{"result": 42}',
            expected_schema={"type": "object", "properties": {"result": {"type": "integer"}}, "required": ["result"]},
        )
        result = JSONSchemaEvaluator().evaluate(inp, {})
        assert result.passed is True
