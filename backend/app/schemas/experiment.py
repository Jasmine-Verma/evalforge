import uuid
from datetime import datetime
from pydantic import BaseModel
from app.models.experiment import ExperimentStatus, ResultStatus


class EvaluatorConfig(BaseModel):
    type: str
    config: dict = {}


class ExperimentCreate(BaseModel):
    project_id: uuid.UUID
    name: str
    description: str | None = None
    dataset_id: uuid.UUID
    prompt_id: uuid.UUID
    provider: str
    model: str
    generation_params: dict | None = None
    evaluator_configs: list[EvaluatorConfig] | None = None


class ExperimentResponse(BaseModel):
    id: uuid.UUID
    project_id: uuid.UUID
    name: str
    description: str | None
    dataset_id: uuid.UUID
    prompt_id: uuid.UUID
    provider: str
    model: str
    generation_params: dict | None
    evaluator_configs: list | None
    status: ExperimentStatus
    started_at: datetime | None
    completed_at: datetime | None
    error_message: str | None
    aggregate_metrics: dict | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ExperimentResultResponse(BaseModel):
    id: uuid.UUID
    experiment_id: uuid.UUID
    test_case_id: uuid.UUID | None
    case_snapshot: dict | None
    input: str
    expected_output: str | None
    actual_output: str | None
    provider_response: dict | None
    latency_ms: float | None
    input_tokens: int | None
    output_tokens: int | None
    total_tokens: int | None
    estimated_cost: float | None
    evaluator_results: list | None
    overall_score: float | None
    status: ResultStatus
    error_message: str | None
    created_at: datetime

    model_config = {"from_attributes": True}
