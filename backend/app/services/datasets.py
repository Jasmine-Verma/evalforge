import uuid
from sqlalchemy.orm import Session
from sqlalchemy import select
from app.models.dataset import Dataset, TestCase
from app.schemas.dataset import DatasetCreate, DatasetUpdate, TestCaseCreate, TestCaseUpdate


def create_dataset(db: Session, data: DatasetCreate) -> Dataset:
    dataset = Dataset(**data.model_dump())
    db.add(dataset)
    db.commit()
    db.refresh(dataset)
    return dataset


def get_dataset(db: Session, dataset_id: uuid.UUID) -> Dataset | None:
    return db.get(Dataset, dataset_id)


def list_datasets(db: Session, project_id: uuid.UUID | None = None, skip: int = 0, limit: int = 50) -> list[Dataset]:
    q = select(Dataset)
    if project_id:
        q = q.where(Dataset.project_id == project_id)
    return list(db.execute(q.offset(skip).limit(limit)).scalars().all())


def update_dataset(db: Session, dataset_id: uuid.UUID, data: DatasetUpdate) -> Dataset | None:
    dataset = db.get(Dataset, dataset_id)
    if not dataset:
        return None
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(dataset, field, value)
    db.commit()
    db.refresh(dataset)
    return dataset


def delete_dataset(db: Session, dataset_id: uuid.UUID) -> bool:
    dataset = db.get(Dataset, dataset_id)
    if not dataset:
        return False
    db.delete(dataset)
    db.commit()
    return True


def create_test_case(db: Session, dataset_id: uuid.UUID, data: TestCaseCreate) -> TestCase:
    tc = TestCase(dataset_id=dataset_id, **data.model_dump())
    db.add(tc)
    db.commit()
    db.refresh(tc)
    return tc


def get_test_case(db: Session, test_case_id: uuid.UUID) -> TestCase | None:
    return db.get(TestCase, test_case_id)


def list_test_cases(db: Session, dataset_id: uuid.UUID) -> list[TestCase]:
    return list(db.execute(select(TestCase).where(TestCase.dataset_id == dataset_id)).scalars().all())


def update_test_case(db: Session, test_case_id: uuid.UUID, data: TestCaseUpdate) -> TestCase | None:
    tc = db.get(TestCase, test_case_id)
    if not tc:
        return None
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(tc, field, value)
    db.commit()
    db.refresh(tc)
    return tc


def delete_test_case(db: Session, test_case_id: uuid.UUID) -> bool:
    tc = db.get(TestCase, test_case_id)
    if not tc:
        return False
    db.delete(tc)
    db.commit()
    return True


def snapshot_dataset(db: Session, dataset_id: uuid.UUID) -> dict:
    dataset = db.get(Dataset, dataset_id)
    if not dataset:
        raise ValueError(f"Dataset {dataset_id} not found")
    cases = list_test_cases(db, dataset_id)
    return {
        "id": str(dataset.id),
        "name": dataset.name,
        "description": dataset.description,
        "test_cases": [
            {
                "id": str(tc.id),
                "case_id": tc.case_id,
                "input": tc.input,
                "expected_output": tc.expected_output,
                "reference_context": tc.reference_context,
                "expected_schema": tc.expected_schema,
                "tags": tc.tags,
                "metadata_": tc.metadata_,
            }
            for tc in cases
        ],
    }
