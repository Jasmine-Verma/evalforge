import uuid
import csv
import json
import io
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.dataset import (
    DatasetCreate, DatasetUpdate, DatasetResponse,
    TestCaseCreate, TestCaseUpdate, TestCaseResponse,
)
from app.services import datasets as svc

router = APIRouter()


def _dataset_response(dataset) -> dict:
    item = DatasetResponse.model_validate(dataset).model_dump()
    item["test_case_count"] = len(dataset.test_cases)
    return item


@router.post("/", response_model=DatasetResponse, status_code=201)
def create_dataset(data: DatasetCreate, db: Session = Depends(get_db)):
    dataset = svc.create_dataset(db, data)
    return _dataset_response(dataset)


@router.get("/", response_model=list[DatasetResponse])
def list_datasets(project_id: uuid.UUID | None = None, skip: int = 0, limit: int = 50, db: Session = Depends(get_db)):
    datasets = svc.list_datasets(db, project_id=project_id, skip=skip, limit=limit)
    return [_dataset_response(d) for d in datasets]


@router.get("/{dataset_id}", response_model=DatasetResponse)
def get_dataset(dataset_id: uuid.UUID, db: Session = Depends(get_db)):
    dataset = svc.get_dataset(db, dataset_id)
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
    return _dataset_response(dataset)


@router.patch("/{dataset_id}", response_model=DatasetResponse)
def update_dataset(dataset_id: uuid.UUID, data: DatasetUpdate, db: Session = Depends(get_db)):
    dataset = svc.update_dataset(db, dataset_id, data)
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
    return _dataset_response(dataset)


@router.delete("/{dataset_id}", status_code=204)
def delete_dataset(dataset_id: uuid.UUID, db: Session = Depends(get_db)):
    if not svc.delete_dataset(db, dataset_id):
        raise HTTPException(status_code=404, detail="Dataset not found")


@router.post("/{dataset_id}/cases", response_model=TestCaseResponse, status_code=201)
def create_test_case(dataset_id: uuid.UUID, data: TestCaseCreate, db: Session = Depends(get_db)):
    if not svc.get_dataset(db, dataset_id):
        raise HTTPException(status_code=404, detail="Dataset not found")
    return svc.create_test_case(db, dataset_id, data)


@router.get("/{dataset_id}/cases", response_model=list[TestCaseResponse])
def list_test_cases(dataset_id: uuid.UUID, db: Session = Depends(get_db)):
    if not svc.get_dataset(db, dataset_id):
        raise HTTPException(status_code=404, detail="Dataset not found")
    return svc.list_test_cases(db, dataset_id)


@router.patch("/{dataset_id}/cases/{case_id}", response_model=TestCaseResponse)
def update_test_case(dataset_id: uuid.UUID, case_id: uuid.UUID, data: TestCaseUpdate, db: Session = Depends(get_db)):
    tc = svc.update_test_case(db, case_id, data)
    if not tc:
        raise HTTPException(status_code=404, detail="Test case not found")
    return tc


@router.delete("/{dataset_id}/cases/{case_id}", status_code=204)
def delete_test_case(dataset_id: uuid.UUID, case_id: uuid.UUID, db: Session = Depends(get_db)):
    if not svc.delete_test_case(db, case_id):
        raise HTTPException(status_code=404, detail="Test case not found")


@router.post("/{dataset_id}/upload")
def upload_dataset(dataset_id: uuid.UUID, file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not svc.get_dataset(db, dataset_id):
        raise HTTPException(status_code=404, detail="Dataset not found")

    content = file.file.read().decode("utf-8")
    filename = file.filename or ""

    if filename.endswith(".json"):
        try:
            cases = json.loads(content)
            if not isinstance(cases, list):
                raise HTTPException(status_code=400, detail="JSON must be an array of test cases")
        except json.JSONDecodeError as e:
            raise HTTPException(status_code=400, detail=f"Invalid JSON: {e}")
    elif filename.endswith(".csv"):
        reader = csv.DictReader(io.StringIO(content))
        cases = list(reader)
    else:
        raise HTTPException(status_code=400, detail="Only .json and .csv files are supported")

    created = []
    for i, row in enumerate(cases):
        raw_tags = row.get("tags", "")
        tags = None
        if raw_tags and isinstance(raw_tags, str) and raw_tags.startswith("["):
            try:
                tags = json.loads(raw_tags)
            except json.JSONDecodeError:
                tags = None
        elif isinstance(raw_tags, list):
            tags = raw_tags

        tc_data = TestCaseCreate(
            case_id=row.get("case_id", f"case_{i + 1}"),
            input=row.get("input", ""),
            expected_output=row.get("expected_output") or None,
            reference_context=row.get("reference_context") or None,
            tags=tags,
        )
        created.append(svc.create_test_case(db, dataset_id, tc_data))

    return {"created": len(created)}


@router.get("/{dataset_id}/export")
def export_dataset(dataset_id: uuid.UUID, db: Session = Depends(get_db)):
    dataset = svc.get_dataset(db, dataset_id)
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
    cases = svc.list_test_cases(db, dataset_id)
    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=["case_id", "input", "expected_output", "reference_context", "tags"])
    writer.writeheader()
    for tc in cases:
        writer.writerow({
            "case_id": tc.case_id,
            "input": tc.input,
            "expected_output": tc.expected_output or "",
            "reference_context": tc.reference_context or "",
            "tags": json.dumps(tc.tags) if tc.tags else "",
        })
    output.seek(0)
    return StreamingResponse(
        output,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={dataset.name}.csv"},
    )
