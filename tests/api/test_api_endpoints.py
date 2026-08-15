"""API endpoint smoke tests — verifies all routes respond correctly."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../backend'))

import pytest
import asyncio
from httpx import AsyncClient, ASGITransport
from app.main import app


@pytest.fixture(scope="module")
def event_loop():
    loop = asyncio.new_event_loop()
    yield loop
    loop.close()


@pytest.fixture(scope="module")
async def client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c


@pytest.fixture(scope="module")
async def token(client: AsyncClient):
    await client.post("/api/v1/auth/register", json={
        "username": "api_smoke_user",
        "email": "smoke@test.com",
        "full_name": "Smoke Tester",
        "password": "Smoke@Test1",
        "role": "administrator"
    })
    res = await client.post("/api/v1/auth/login", json={
        "username": "api_smoke_user",
        "password": "Smoke@Test1"
    })
    return res.json()["access_token"]


@pytest.fixture(scope="module")
async def h(token):
    return {"Authorization": f"Bearer {token}"}


# Health endpoints
@pytest.mark.asyncio
async def test_root(client: AsyncClient):
    res = await client.get("/")
    assert res.status_code == 200
    data = res.json()
    assert data["name"] == "ForensicAI"
    assert data["status"] == "operational"


@pytest.mark.asyncio
async def test_health(client: AsyncClient):
    res = await client.get("/health")
    assert res.status_code == 200
    assert "status" in res.json()


@pytest.mark.asyncio
async def test_openapi_docs(client: AsyncClient):
    res = await client.get("/api/docs")
    assert res.status_code == 200


# Auth endpoints
@pytest.mark.asyncio
async def test_auth_register_route_exists(client: AsyncClient):
    res = await client.post("/api/v1/auth/register", json={})
    assert res.status_code in (400, 422)  # Validation error, not 404


@pytest.mark.asyncio
async def test_auth_login_route_exists(client: AsyncClient):
    res = await client.post("/api/v1/auth/login", json={})
    assert res.status_code in (400, 401, 422)


@pytest.mark.asyncio
async def test_auth_me_requires_token(client: AsyncClient):
    res = await client.get("/api/v1/auth/me")
    assert res.status_code == 403


# Cases endpoints
@pytest.mark.asyncio
async def test_cases_list_requires_auth(client: AsyncClient):
    res = await client.get("/api/v1/cases")
    assert res.status_code == 403


@pytest.mark.asyncio
async def test_cases_list_with_auth(client: AsyncClient, h: dict):
    res = await client.get("/api/v1/cases", headers=h)
    assert res.status_code == 200


@pytest.mark.asyncio
async def test_dashboard_stats_with_auth(client: AsyncClient, h: dict):
    res = await client.get("/api/v1/cases/dashboard/stats", headers=h)
    assert res.status_code == 200


# Evidence endpoints
@pytest.mark.asyncio
async def test_evidence_list_requires_case(client: AsyncClient, h: dict):
    res = await client.get("/api/v1/evidence/case/nonexistent", headers=h)
    assert res.status_code in (200, 404)


# Admin endpoints
@pytest.mark.asyncio
async def test_admin_users_with_admin(client: AsyncClient, h: dict):
    res = await client.get("/api/v1/admin/users", headers=h)
    assert res.status_code == 200


@pytest.mark.asyncio
async def test_admin_stats(client: AsyncClient, h: dict):
    res = await client.get("/api/v1/admin/stats", headers=h)
    assert res.status_code == 200


@pytest.mark.asyncio
async def test_audit_logs(client: AsyncClient, h: dict):
    res = await client.get("/api/v1/admin/audit-logs", headers=h)
    assert res.status_code == 200


# TOD endpoint
@pytest.mark.asyncio
async def test_time_of_death_endpoint(client: AsyncClient, h: dict):
    # Create a case first
    case = await client.post("/api/v1/cases", json={
        "title": "TOD API Test Case",
        "description": "Testing time of death API endpoint functionality",
        "priority": "medium"
    }, headers=h)
    case_id = case.json()["id"]

    res = await client.post("/api/v1/autopsy/time-of-death", json={
        "case_id": case_id,
        "rigor_mortis_stage": "full",
        "livor_mortis_stage": "fixed",
        "body_temperature_celsius": 29.5,
        "ambient_temperature_celsius": 20.0
    }, headers=h)
    assert res.status_code == 200
    data = res.json()
    assert "pmi_min_hours" in data
    assert "pmi_max_hours" in data
    assert "confidence" in data
    assert "disclaimer" in data
