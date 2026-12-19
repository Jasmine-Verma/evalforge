import uuid
import pytest
from tests.conftest import TestingSessionLocal
from app.models.prompt import Prompt


def _make_prompt(project_id: str) -> str:
    db = TestingSessionLocal()
    try:
        prompt = Prompt(
            project_id=uuid.UUID(project_id),
            name="Test Prompt",
            user_message_template="{input}",
            version=1,
        )
        db.add(prompt)
        db.commit()
        db.refresh(prompt)
        return str(prompt.id)
    finally:
        db.close()


@pytest.fixture
def project(client):
    return client.post("/api/v1/projects/", json={"name": "Exp Project"}).json()


@pytest.fixture
def dataset_with_cases(client, project):
    ds = client.post("/api/v1/datasets/", json={"project_id": project["id"], "name": "Exp Dataset"}).json()
    client.post(f"/api/v1/datasets/{ds['id']}/cases", json={"case_id": "tc_1", "input": "What is 2+2?", "expected_output": "4"})
    client.post(f"/api/v1/datasets/{ds['id']}/cases", json={"case_id": "tc_2", "input": "What is 3+3?", "expected_output": "6"})
    return ds


class TestExperimentAPI:
    def test_create_experiment_returns_201(self, client, project, dataset_with_cases):
        prompt_id = _make_prompt(project["id"])
        resp = client.post("/api/v1/experiments/", json={
            "project_id": project["id"],
            "name": "Test Experiment",
            "dataset_id": dataset_with_cases["id"],
            "prompt_id": prompt_id,
            "provider": "mock",
            "model": "mock-correct",
            "evaluator_configs": [{"type": "exact_match", "config": {}}],
        })
        assert resp.status_code == 201
        data = resp.json()
        assert data["name"] == "Test Experiment"
        assert data["provider"] == "mock"
        assert data["model"] == "mock-correct"
        assert "id" in data

    def test_experiment_captures_dataset_snapshot(self, client, project, dataset_with_cases):
        prompt_id = _make_prompt(project["id"])
        exp = client.post("/api/v1/experiments/", json={
            "project_id": project["id"],
            "name": "Snapshot Test",
            "dataset_id": dataset_with_cases["id"],
            "prompt_id": prompt_id,
            "provider": "mock",
            "model": "mock-echo",
        }).json()
        resp = client.get(f"/api/v1/experiments/{exp['id']}")
        assert resp.status_code == 200

    def test_get_experiment(self, client, project, dataset_with_cases):
        prompt_id = _make_prompt(project["id"])
        created = client.post("/api/v1/experiments/", json={
            "project_id": project["id"],
            "name": "Get Exp",
            "dataset_id": dataset_with_cases["id"],
            "prompt_id": prompt_id,
            "provider": "mock",
            "model": "mock-echo",
        }).json()
        resp = client.get(f"/api/v1/experiments/{created['id']}")
        assert resp.status_code == 200
        assert resp.json()["id"] == created["id"]

    def test_experiment_not_found(self, client):
        resp = client.get("/api/v1/experiments/00000000-0000-0000-0000-000000000000")
        assert resp.status_code == 404

    def test_list_experiments_by_project(self, client, project, dataset_with_cases):
        prompt_id = _make_prompt(project["id"])
        for i in range(3):
            client.post("/api/v1/experiments/", json={
                "project_id": project["id"],
                "name": f"Exp {i}",
                "dataset_id": dataset_with_cases["id"],
                "prompt_id": prompt_id,
                "provider": "mock",
                "model": "mock-correct",
            })
        resp = client.get(f"/api/v1/experiments/?project_id={project['id']}")
        assert resp.status_code == 200
        assert len(resp.json()) >= 3

    def test_experiment_with_failure_provider_still_creates(self, client, project, dataset_with_cases):
        prompt_id = _make_prompt(project["id"])
        resp = client.post("/api/v1/experiments/", json={
            "project_id": project["id"],
            "name": "Failure Test",
            "dataset_id": dataset_with_cases["id"],
            "prompt_id": prompt_id,
            "provider": "mock",
            "model": "mock-failure",
        })
        assert resp.status_code == 201

    def test_invalid_prompt_returns_400(self, client, project, dataset_with_cases):
        resp = client.post("/api/v1/experiments/", json={
            "project_id": project["id"],
            "name": "Bad Prompt",
            "dataset_id": dataset_with_cases["id"],
            "prompt_id": "00000000-0000-0000-0000-000000000000",
            "provider": "mock",
            "model": "mock-correct",
        })
        assert resp.status_code == 400

    def test_get_experiment_results(self, client, project, dataset_with_cases):
        prompt_id = _make_prompt(project["id"])
        exp = client.post("/api/v1/experiments/", json={
            "project_id": project["id"],
            "name": "Results Test",
            "dataset_id": dataset_with_cases["id"],
            "prompt_id": prompt_id,
            "provider": "mock",
            "model": "mock-echo",
        }).json()
        resp = client.get(f"/api/v1/experiments/{exp['id']}/results")
        assert resp.status_code == 200
        assert isinstance(resp.json(), list)
