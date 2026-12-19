import uuid
from datetime import datetime
from pydantic import BaseModel


class PromptCreate(BaseModel):
    project_id: uuid.UUID
    name: str
    description: str | None = None
    system_message: str | None = None
    user_message_template: str
    variables: list[str] | None = None


class PromptUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    system_message: str | None = None
    user_message_template: str | None = None
    variables: list[str] | None = None


class PromptResponse(BaseModel):
    id: uuid.UUID
    project_id: uuid.UUID
    name: str
    description: str | None
    system_message: str | None
    user_message_template: str
    variables: list[str] | None
    version: int
    parent_id: uuid.UUID | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
