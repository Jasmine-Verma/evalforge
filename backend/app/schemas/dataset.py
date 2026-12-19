import uuid
from datetime import datetime
from pydantic import BaseModel


class TestCaseCreate(BaseModel):
    case_id: str
    input: str
    expected_output: str | None = None
    reference_context: str | None = None
    expected_schema: dict | None = None
    tags: list[str] | None = None
    metadata_: dict | None = None


class TestCaseUpdate(BaseModel):
    case_id: str | None = None
    input: str | None = None
    expected_output: str | None = None
    reference_context: str | None = None
    expected_schema: dict | None = None
    tags: list[str] | None = None
    metadata_: dict | None = None


class TestCaseResponse(BaseModel):
    id: uuid.UUID
    dataset_id: uuid.UUID
    case_id: str
    input: str
    expected_output: str | None
    reference_context: str | None
    expected_schema: dict | None
    tags: list[str] | None
    metadata_: dict | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class DatasetCreate(BaseModel):
    project_id: uuid.UUID
    name: str
    description: str | None = None


class DatasetUpdate(BaseModel):
    name: str | None = None
    description: str | None = None


class DatasetResponse(BaseModel):
    id: uuid.UUID
    project_id: uuid.UUID
    name: str
    description: str | None
    created_at: datetime
    updated_at: datetime
    test_case_count: int = 0

    model_config = {"from_attributes": True}
