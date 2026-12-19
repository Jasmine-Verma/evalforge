import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.prompt import PromptCreate, PromptUpdate, PromptResponse
from app.services import prompts as svc

router = APIRouter()


@router.post("/", response_model=PromptResponse, status_code=201)
def create_prompt(data: PromptCreate, db: Session = Depends(get_db)):
    return svc.create_prompt(db, data)


@router.get("/", response_model=list[PromptResponse])
def list_prompts(project_id: uuid.UUID | None = None, skip: int = 0, limit: int = 50, db: Session = Depends(get_db)):
    return svc.list_prompts(db, project_id=project_id, skip=skip, limit=limit)


@router.get("/{prompt_id}", response_model=PromptResponse)
def get_prompt(prompt_id: uuid.UUID, db: Session = Depends(get_db)):
    prompt = svc.get_prompt(db, prompt_id)
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")
    return prompt


@router.patch("/{prompt_id}", response_model=PromptResponse)
def update_prompt(prompt_id: uuid.UUID, data: PromptUpdate, db: Session = Depends(get_db)):
    prompt = svc.update_prompt(db, prompt_id, data)
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")
    return prompt


@router.delete("/{prompt_id}", status_code=204)
def delete_prompt(prompt_id: uuid.UUID, db: Session = Depends(get_db)):
    if not svc.delete_prompt(db, prompt_id):
        raise HTTPException(status_code=404, detail="Prompt not found")
