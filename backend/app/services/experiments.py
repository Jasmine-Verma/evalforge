import uuid
from sqlalchemy.orm import Session
from sqlalchemy import select
from app.models.experiment import Experiment, ExperimentResult
from app.models.prompt import Prompt
from app.schemas.experiment import ExperimentCreate
from app.services.datasets import snapshot_dataset


def _snapshot_prompt(prompt: Prompt) -> dict:
    return {
        "id": str(prompt.id),
        "name": prompt.name,
        "version": prompt.version,
        "system_message": prompt.system_message,
        "user_message_template": prompt.user_message_template,
        "variables": prompt.variables,
    }


def create_experiment(db: Session, data: ExperimentCreate) -> Experiment:
    dataset_snap = snapshot_dataset(db, data.dataset_id)

    prompt = db.get(Prompt, data.prompt_id)
    if not prompt:
        raise ValueError(f"Prompt {data.prompt_id} not found")
    prompt_snap = _snapshot_prompt(prompt)

    ev_configs = [ec.model_dump() for ec in data.evaluator_configs] if data.evaluator_configs else None

    experiment = Experiment(
        project_id=data.project_id,
        name=data.name,
        description=data.description,
        dataset_id=data.dataset_id,
        dataset_snapshot=dataset_snap,
        prompt_id=data.prompt_id,
        prompt_snapshot=prompt_snap,
        provider=data.provider,
        model=data.model,
        generation_params=data.generation_params,
        evaluator_configs=ev_configs,
    )
    db.add(experiment)
    db.commit()
    db.refresh(experiment)
    return experiment


def get_experiment(db: Session, experiment_id: uuid.UUID) -> Experiment | None:
    return db.get(Experiment, experiment_id)


def list_experiments(db: Session, project_id: uuid.UUID | None = None, skip: int = 0, limit: int = 50) -> list[Experiment]:
    q = select(Experiment)
    if project_id:
        q = q.where(Experiment.project_id == project_id)
    return list(db.execute(q.order_by(Experiment.created_at.desc()).offset(skip).limit(limit)).scalars().all())


def list_experiment_results(db: Session, experiment_id: uuid.UUID) -> list[ExperimentResult]:
    return list(
        db.execute(select(ExperimentResult).where(ExperimentResult.experiment_id == experiment_id)).scalars().all()
    )
