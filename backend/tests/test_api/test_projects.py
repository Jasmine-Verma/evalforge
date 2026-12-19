class TestProjectAPI:
    def test_create_project(self, client):
        resp = client.post("/api/v1/projects/", json={"name": "Test Project", "description": "A test", "use_case_category": "QA"})
        assert resp.status_code == 201
        data = resp.json()
        assert data["name"] == "Test Project"
        assert data["description"] == "A test"
        assert data["use_case_category"] == "QA"
        assert "id" in data
        assert "created_at" in data

    def test_list_projects(self, client):
        client.post("/api/v1/projects/", json={"name": "List Project A"})
        client.post("/api/v1/projects/", json={"name": "List Project B"})
        resp = client.get("/api/v1/projects/")
        assert resp.status_code == 200
        names = [p["name"] for p in resp.json()]
        assert "List Project A" in names
        assert "List Project B" in names

    def test_get_project(self, client):
        created = client.post("/api/v1/projects/", json={"name": "Fetch Me"}).json()
        resp = client.get(f"/api/v1/projects/{created['id']}")
        assert resp.status_code == 200
        assert resp.json()["name"] == "Fetch Me"

    def test_get_project_not_found(self, client):
        resp = client.get("/api/v1/projects/00000000-0000-0000-0000-000000000000")
        assert resp.status_code == 404

    def test_update_project(self, client):
        created = client.post("/api/v1/projects/", json={"name": "Old Name"}).json()
        resp = client.patch(f"/api/v1/projects/{created['id']}", json={"name": "New Name"})
        assert resp.status_code == 200
        assert resp.json()["name"] == "New Name"

    def test_update_preserves_unset_fields(self, client):
        created = client.post("/api/v1/projects/", json={"name": "Preserve Me", "description": "original"}).json()
        client.patch(f"/api/v1/projects/{created['id']}", json={"name": "Updated"})
        resp = client.get(f"/api/v1/projects/{created['id']}")
        assert resp.json()["description"] == "original"

    def test_delete_project(self, client):
        created = client.post("/api/v1/projects/", json={"name": "To Delete"}).json()
        resp = client.delete(f"/api/v1/projects/{created['id']}")
        assert resp.status_code == 204
        resp = client.get(f"/api/v1/projects/{created['id']}")
        assert resp.status_code == 404

    def test_delete_not_found(self, client):
        resp = client.delete("/api/v1/projects/00000000-0000-0000-0000-000000000000")
        assert resp.status_code == 404

    def test_create_project_missing_name(self, client):
        resp = client.post("/api/v1/projects/", json={"description": "No name"})
        assert resp.status_code == 422
