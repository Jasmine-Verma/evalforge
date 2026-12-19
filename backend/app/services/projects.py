import uuid
from sqlalchemy.orm import Session
from sqlalchemy import select
from app.models.project import Project
from app.schemas.project import ProjectCreate, ProjectUpdate


def create_project(db: Session, data: ProjectCreate) -> Project:
    project = Project(**data.model_dump())
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


def get_project(db: Session, project_id: uuid.UUID) -> Project | None:
    return db.get(Project, project_id)


def list_projects(db: Session, skip: int = 0, limit: int = 50) -> list[Project]:
    return list(db.execute(select(Project).offset(skip).limit(limit)).scalars().all())


def update_project(db: Session, project_id: uuid.UUID, data: ProjectUpdate) -> Project | None:
    project = db.get(Project, project_id)
    if not project:
        return None
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(project, field, value)
    db.commit()
    db.refresh(project)
    return project


def delete_project(db: Session, project_id: uuid.UUID) -> bool:
    project = db.get(Project, project_id)
    if not project:
        return False
    db.delete(project)
    db.commit()
    return True
