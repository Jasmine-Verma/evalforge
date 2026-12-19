import io
import json
import pytest


@pytest.fixture
def project(client):
    return client.post("/api/v1/projects/", json={"name": "Dataset Test Project"}).json()


@pytest.fixture
def dataset(client, project):
    return client.post("/api/v1/datasets/", json={"project_id": project["id"], "name": "Test Dataset"}).json()


class TestDatasetAPI:
    def test_create_dataset(self, client, project):
        resp = client.post("/api/v1/datasets/", json={"project_id": project["id"], "name": "My Dataset", "description": "desc"})
        assert resp.status_code == 201
        assert resp.json()["name"] == "My Dataset"

    def test_list_datasets_by_project(self, client, project, dataset):
        resp = client.get(f"/api/v1/datasets/?project_id={project['id']}")
        assert resp.status_code == 200
        assert any(d["id"] == dataset["id"] for d in resp.json())

    def test_get_dataset(self, client, dataset):
        resp = client.get(f"/api/v1/datasets/{dataset['id']}")
        assert resp.status_code == 200
        assert resp.json()["id"] == dataset["id"]

    def test_dataset_not_found(self, client):
        resp = client.get("/api/v1/datasets/00000000-0000-0000-0000-000000000000")
        assert resp.status_code == 404

    def test_update_dataset(self, client, dataset):
        resp = client.patch(f"/api/v1/datasets/{dataset['id']}", json={"name": "Renamed"})
        assert resp.status_code == 200
        assert resp.json()["name"] == "Renamed"

    def test_delete_dataset(self, client, project):
        ds = client.post("/api/v1/datasets/", json={"project_id": project["id"], "name": "To Delete"}).json()
        resp = client.delete(f"/api/v1/datasets/{ds['id']}")
        assert resp.status_code == 204
        assert client.get(f"/api/v1/datasets/{ds['id']}").status_code == 404

    def test_create_test_case(self, client, dataset):
        resp = client.post(f"/api/v1/datasets/{dataset['id']}/cases", json={
            "case_id": "tc_001",
            "input": "What is 2+2?",
            "expected_output": "4",
        })
        assert resp.status_code == 201
        data = resp.json()
        assert data["case_id"] == "tc_001"
        assert data["input"] == "What is 2+2?"

    def test_list_test_cases(self, client, dataset):
        client.post(f"/api/v1/datasets/{dataset['id']}/cases", json={"case_id": "tc_1", "input": "Q1", "expected_output": "A1"})
        client.post(f"/api/v1/datasets/{dataset['id']}/cases", json={"case_id": "tc_2", "input": "Q2", "expected_output": "A2"})
        resp = client.get(f"/api/v1/datasets/{dataset['id']}/cases")
        assert resp.status_code == 200
        assert len(resp.json()) >= 2

    def test_delete_test_case(self, client, dataset):
        tc = client.post(f"/api/v1/datasets/{dataset['id']}/cases", json={"case_id": "tc_del", "input": "Q"}).json()
        resp = client.delete(f"/api/v1/datasets/{dataset['id']}/cases/{tc['id']}")
        assert resp.status_code == 204

    def test_dataset_case_count(self, client, project):
        ds = client.post("/api/v1/datasets/", json={"project_id": project["id"], "name": "Count DS"}).json()
        client.post(f"/api/v1/datasets/{ds['id']}/cases", json={"case_id": "c1", "input": "Q"})
        client.post(f"/api/v1/datasets/{ds['id']}/cases", json={"case_id": "c2", "input": "Q"})
        resp = client.get(f"/api/v1/datasets/{ds['id']}")
        assert resp.json()["test_case_count"] == 2

    def test_upload_csv(self, client, dataset):
        csv_content = "case_id,input,expected_output\ntc_a,What is 1+1?,2\ntc_b,Capital of France?,Paris\n"
        files = {"file": ("test.csv", io.BytesIO(csv_content.encode()), "text/csv")}
        resp = client.post(f"/api/v1/datasets/{dataset['id']}/upload", files=files)
        assert resp.status_code == 200
        assert resp.json()["created"] == 2

    def test_upload_json(self, client, dataset):
        cases = [{"case_id": "tc_j1", "input": "Hello?", "expected_output": "Hi"}]
        files = {"file": ("test.json", io.BytesIO(json.dumps(cases).encode()), "application/json")}
        resp = client.post(f"/api/v1/datasets/{dataset['id']}/upload", files=files)
        assert resp.status_code == 200
        assert resp.json()["created"] == 1

    def test_upload_invalid_file_type(self, client, dataset):
        files = {"file": ("test.txt", io.BytesIO(b"bad"), "text/plain")}
        resp = client.post(f"/api/v1/datasets/{dataset['id']}/upload", files=files)
        assert resp.status_code == 400

    def test_export_csv(self, client, dataset):
        client.post(f"/api/v1/datasets/{dataset['id']}/cases", json={"case_id": "export_1", "input": "Export me", "expected_output": "Done"})
        resp = client.get(f"/api/v1/datasets/{dataset['id']}/export")
        assert resp.status_code == 200
        assert "text/csv" in resp.headers["content-type"]
        assert "export_1" in resp.text
