import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_create_case(async_client: AsyncClient, auth_headers: dict):
    response = await async_client.post("/api/v1/cases", json={
        "title": "Test Homicide Case",
        "description": "A test case for automated testing of the forensic AI system",
        "priority": "high",
        "victim_info": {
            "full_name": "John Test",
            "age": 35,
            "gender": "male"
        }
    }, headers=auth_headers)
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test Homicide Case"
    assert data["priority"] == "high"
    assert data["status"] == "open"
    assert "case_number" in data
    assert data["case_number"].startswith("CASE-")
    return data["id"]


@pytest.mark.asyncio
async def test_list_cases(async_client: AsyncClient, auth_headers: dict):
    response = await async_client.get("/api/v1/cases", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "cases" in data
    assert "total" in data
    assert isinstance(data["cases"], list)


@pytest.mark.asyncio
async def test_list_cases_pagination(async_client: AsyncClient, auth_headers: dict):
    response = await async_client.get("/api/v1/cases?page=1&page_size=5", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["page"] == 1
    assert data["page_size"] == 5
    assert len(data["cases"]) <= 5


@pytest.mark.asyncio
async def test_list_cases_filter_status(async_client: AsyncClient, auth_headers: dict):
    response = await async_client.get("/api/v1/cases?status=open", headers=auth_headers)
    assert response.status_code == 200
    for case in response.json()["cases"]:
        assert case["status"] == "open"


@pytest.mark.asyncio
async def test_search_cases(async_client: AsyncClient, auth_headers: dict):
    response = await async_client.get("/api/v1/cases?search=Test", headers=auth_headers)
    assert response.status_code == 200


@pytest.mark.asyncio
async def test_get_case_detail(async_client: AsyncClient, auth_headers: dict):
    # Create a case first
    create = await async_client.post("/api/v1/cases", json={
        "title": "Detail Test Case",
        "description": "Testing case detail retrieval",
        "priority": "medium"
    }, headers=auth_headers)
    case_id = create.json()["id"]

    response = await async_client.get(f"/api/v1/cases/{case_id}", headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["id"] == case_id


@pytest.mark.asyncio
async def test_update_case(async_client: AsyncClient, auth_headers: dict):
    create = await async_client.post("/api/v1/cases", json={
        "title": "Update Test Case",
        "description": "Testing case update functionality in the system",
        "priority": "low"
    }, headers=auth_headers)
    case_id = create.json()["id"]

    response = await async_client.put(f"/api/v1/cases/{case_id}", json={
        "priority": "critical",
        "status": "active"
    }, headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["priority"] == "critical"
    assert data["status"] == "active"


@pytest.mark.asyncio
async def test_delete_case(async_client: AsyncClient, auth_headers: dict):
    create = await async_client.post("/api/v1/cases", json={
        "title": "Delete Test Case",
        "description": "This case will be deleted in the test",
        "priority": "low"
    }, headers=auth_headers)
    case_id = create.json()["id"]

    response = await async_client.delete(f"/api/v1/cases/{case_id}", headers=auth_headers)
    assert response.status_code == 204

    # Verify deleted
    get_response = await async_client.get(f"/api/v1/cases/{case_id}", headers=auth_headers)
    assert get_response.status_code == 404


@pytest.mark.asyncio
async def test_get_dashboard_stats(async_client: AsyncClient, auth_headers: dict):
    response = await async_client.get("/api/v1/cases/dashboard/stats", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "total_cases" in data
    assert "open_cases" in data
    assert "monthly_cases" in data
