import uuid
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.experiment import ExperimentCreate, ExperimentResponse, ExperimentResultResponse
from app.services import experiments as svc
from app.engine.executor import run_experiment

router = APIRouter()


@router.post("/", response_model=ExperimentResponse, status_code=201)
def create_experiment(data: ExperimentCreate, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    try:
        experiment = svc.create_experiment(db, data)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    background_tasks.add_task(run_experiment, experiment.id, db)
    return experiment


@router.get("/", response_model=list[ExperimentResponse])
def list_experiments(project_id: uuid.UUID | None = None, skip: int = 0, limit: int = 50, db: Session = Depends(get_db)):
    return svc.list_experiments(db, project_id=project_id, skip=skip, limit=limit)


@router.get("/{experiment_id}", response_model=ExperimentResponse)
def get_experiment(experiment_id: uuid.UUID, db: Session = Depends(get_db)):
    experiment = svc.get_experiment(db, experiment_id)
    if not experiment:
        raise HTTPException(status_code=404, detail="Experiment not found")
    return experiment


@router.get("/{experiment_id}/results", response_model=list[ExperimentResultResponse])
def get_experiment_results(experiment_id: uuid.UUID, db: Session = Depends(get_db)):
    if not svc.get_experiment(db, experiment_id):
        raise HTTPException(status_code=404, detail="Experiment not found")
    return svc.list_experiment_results(db, experiment_id)
