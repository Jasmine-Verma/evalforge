import uuid
from sqlalchemy.orm import Session
from sqlalchemy import select
from app.models.prompt import Prompt
from app.schemas.prompt import PromptCreate, PromptUpdate


def create_prompt(db: Session, data: PromptCreate) -> Prompt:
    prompt = Prompt(**data.model_dump())
    db.add(prompt)
    db.commit()
    db.refresh(prompt)
    return prompt


def get_prompt(db: Session, prompt_id: uuid.UUID) -> Prompt | None:
    return db.get(Prompt, prompt_id)


def list_prompts(db: Session, project_id: uuid.UUID | None = None, skip: int = 0, limit: int = 50) -> list[Prompt]:
    q = select(Prompt)
    if project_id:
        q = q.where(Prompt.project_id == project_id)
    return list(db.execute(q.offset(skip).limit(limit)).scalars().all())


def update_prompt(db: Session, prompt_id: uuid.UUID, data: PromptUpdate) -> Prompt | None:
    prompt = db.get(Prompt, prompt_id)
    if not prompt:
        return None
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(prompt, field, value)
    db.commit()
    db.refresh(prompt)
    return prompt


def delete_prompt(db: Session, prompt_id: uuid.UUID) -> bool:
    prompt = db.get(Prompt, prompt_id)
    if not prompt:
        return False
    db.delete(prompt)
    db.commit()
    return True
