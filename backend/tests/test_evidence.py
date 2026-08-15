import pytest
import io
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_upload_evidence(async_client: AsyncClient, auth_headers: dict):
    # Create a case first
    case = await async_client.post("/api/v1/cases", json={
        "title": "Evidence Test Case",
        "description": "Case for testing evidence upload",
        "priority": "medium"
    }, headers=auth_headers)
    case_id = case.json()["id"]

    # Upload a text file
    file_content = b"Test evidence content - forensic report data"
    response = await async_client.post(
        f"/api/v1/evidence/case/{case_id}",
        files={"file": ("test_evidence.txt", io.BytesIO(file_content), "text/plain")},
        data={"title": "Test Evidence", "description": "Test description", "tags": "[]"},
        headers=auth_headers
    )
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test Evidence"
    assert data["case_id"] == case_id
    assert data["evidence_type"] == "text"
    assert data["file_size"] == len(file_content)
    return data["id"], case_id


@pytest.mark.asyncio
async def test_list_evidence(async_client: AsyncClient, auth_headers: dict):
    case = await async_client.post("/api/v1/cases", json={
        "title": "List Evidence Case",
        "description": "Case for listing evidence test",
        "priority": "low"
    }, headers=auth_headers)
    case_id = case.json()["id"]

    response = await async_client.get(
        f"/api/v1/evidence/case/{case_id}",
        headers=auth_headers
    )
    assert response.status_code == 200
    data = response.json()
    assert "evidence" in data
    assert "total" in data


@pytest.mark.asyncio
async def test_upload_large_file_rejected(async_client: AsyncClient, auth_headers: dict):
    case = await async_client.post("/api/v1/cases", json={
        "title": "Large File Test Case",
        "description": "Testing large file rejection",
        "priority": "low"
    }, headers=auth_headers)
    case_id = case.json()["id"]

    # Create a file larger than 50MB
    large_content = b"x" * (51 * 1024 * 1024)
    response = await async_client.post(
        f"/api/v1/evidence/case/{case_id}",
        files={"file": ("large.txt", io.BytesIO(large_content), "text/plain")},
        data={"title": "Large File", "tags": "[]"},
        headers=auth_headers
    )
    assert response.status_code == 413


@pytest.mark.asyncio
async def test_upload_invalid_file_type(async_client: AsyncClient, auth_headers: dict):
    case = await async_client.post("/api/v1/cases", json={
        "title": "Invalid File Type Case",
        "description": "Testing invalid file type rejection",
        "priority": "low"
    }, headers=auth_headers)
    case_id = case.json()["id"]

    response = await async_client.post(
        f"/api/v1/evidence/case/{case_id}",
        files={"file": ("malware.exe", io.BytesIO(b"bad content"), "application/octet-stream")},
        data={"title": "Bad File", "tags": "[]"},
        headers=auth_headers
    )
    assert response.status_code == 400


@pytest.mark.asyncio
async def test_delete_evidence(async_client: AsyncClient, auth_headers: dict):
    case = await async_client.post("/api/v1/cases", json={
        "title": "Delete Evidence Case",
        "description": "Testing evidence deletion",
        "priority": "low"
    }, headers=auth_headers)
    case_id = case.json()["id"]

    upload = await async_client.post(
        f"/api/v1/evidence/case/{case_id}",
        files={"file": ("to_delete.txt", io.BytesIO(b"delete me"), "text/plain")},
        data={"title": "To Delete", "tags": "[]"},
        headers=auth_headers
    )
    ev_id = upload.json()["id"]

    response = await async_client.delete(f"/api/v1/evidence/{ev_id}", headers=auth_headers)
    assert response.status_code == 204
