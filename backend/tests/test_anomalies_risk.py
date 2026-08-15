import pytest
import io
from httpx import AsyncClient


async def _create_case(client, headers, title="Test Anomaly Case"):
    res = await client.post("/api/v1/cases", json={
        "title": title,
        "description": "Test case for anomaly and risk testing",
        "priority": "high",
    }, headers=headers)
    assert res.status_code == 201
    return res.json()["id"]


@pytest.mark.asyncio
async def test_detect_anomalies_empty_case(async_client: AsyncClient, auth_headers: dict):
    case_id = await _create_case(async_client, auth_headers, "Empty Anomaly Case")
    res = await async_client.post(
        f"/api/v1/anomalies/case/{case_id}/detect", headers=auth_headers
    )
    assert res.status_code == 200
    data = res.json()
    assert "anomalies" in data
    assert "total" in data
    assert isinstance(data["anomalies"], list)


@pytest.mark.asyncio
async def test_get_anomalies_list(async_client: AsyncClient, auth_headers: dict):
    case_id = await _create_case(async_client, auth_headers, "Get Anomalies Case")
    res = await async_client.get(
        f"/api/v1/anomalies/case/{case_id}", headers=auth_headers
    )
    assert res.status_code == 200
    assert "anomalies" in res.json()


@pytest.mark.asyncio
async def test_calculate_risk_score(async_client: AsyncClient, auth_headers: dict):
    case_id = await _create_case(async_client, auth_headers, "Risk Score Case")
    res = await async_client.post(
        f"/api/v1/risk/case/{case_id}/calculate", headers=auth_headers
    )
    assert res.status_code == 200
    data = res.json()
    assert "overall_score" in data
    assert 0 <= data["overall_score"] <= 100
    assert data["risk_level"] in ("low", "medium", "high", "critical")
    assert "factors" in data
    assert "recommendations" in data
    assert len(data["recommendations"]) > 0


@pytest.mark.asyncio
async def test_get_risk_score(async_client: AsyncClient, auth_headers: dict):
    case_id = await _create_case(async_client, auth_headers, "Get Risk Case")
    # Calculate first
    await async_client.post(
        f"/api/v1/risk/case/{case_id}/calculate", headers=auth_headers
    )
    # Then retrieve
    res = await async_client.get(
        f"/api/v1/risk/case/{case_id}", headers=auth_headers
    )
    assert res.status_code == 200
    assert "overall_score" in res.json()


@pytest.mark.asyncio
async def test_risk_score_missing(async_client: AsyncClient, auth_headers: dict):
    case_id = await _create_case(async_client, auth_headers, "No Risk Case")
    res = await async_client.get(
        f"/api/v1/risk/case/{case_id}", headers=auth_headers
    )
    # Should return 200 with message or empty, not 404
    assert res.status_code == 200


@pytest.mark.asyncio
async def test_time_of_death_estimation(async_client: AsyncClient, auth_headers: dict):
    case_id = await _create_case(async_client, auth_headers, "TOD Test Case")
    res = await async_client.post("/api/v1/autopsy/time-of-death", json={
        "case_id": case_id,
        "body_temperature_celsius": 28.5,
        "ambient_temperature_celsius": 18.0,
        "body_weight_kg": 75.0,
        "rigor_mortis_stage": "full",
        "livor_mortis_stage": "fixed",
        "environment_type": "air_still",
    }, headers=auth_headers)
    assert res.status_code == 200
    data = res.json()
    assert data["pmi_min_hours"] >= 0
    assert data["pmi_max_hours"] > data["pmi_min_hours"]
    assert 0 <= data["confidence"] <= 1
    assert "disclaimer" in data
    assert "forensic pathologist" in data["disclaimer"].lower()
    assert len(data["contributing_factors"]) >= 2


@pytest.mark.asyncio
async def test_autopsy_upload_text(async_client: AsyncClient, auth_headers: dict):
    case_id = await _create_case(async_client, auth_headers, "Autopsy Text Upload")
    res = await async_client.post(
        f"/api/v1/autopsy/case/{case_id}/upload",
        data={"text_content": """
AUTOPSY REPORT
Cause of Death: Subdural hematoma
Manner of Death: Homicide
Toxicology: Alcohol 0.10 g/dL
PMI: 8-12 hours
"""},
        headers=auth_headers
    )
    assert res.status_code == 201
    data = res.json()
    assert data["case_id"] == case_id
    assert data["status"] in ("pending", "processing", "completed")


@pytest.mark.asyncio
async def test_resolve_anomaly(async_client: AsyncClient, auth_headers: dict):
    case_id = await _create_case(async_client, auth_headers, "Resolve Anomaly Case")
    # Upload evidence first to trigger a potential anomaly
    await async_client.post(
        f"/api/v1/evidence/case/{case_id}",
        files={"file": ("dup.txt", io.BytesIO(b"evidence content"), "text/plain")},
        data={"title": "Dup 1", "tags": "[]"},
        headers=auth_headers
    )
    await async_client.post(
        f"/api/v1/evidence/case/{case_id}",
        files={"file": ("dup.txt", io.BytesIO(b"evidence content"), "text/plain")},
        data={"title": "Dup 2", "tags": "[]"},
        headers=auth_headers
    )
    # Detect
    detect = await async_client.post(
        f"/api/v1/anomalies/case/{case_id}/detect", headers=auth_headers
    )
    anomalies = detect.json()["anomalies"]

    if anomalies:
        anomaly_id = anomalies[0]["id"]
        res = await async_client.put(
            f"/api/v1/anomalies/{anomaly_id}/resolve",
            json={"resolution_notes": "Verified as duplicate upload, removed extra copy."},
            headers=auth_headers
        )
        assert res.status_code == 200
        assert res.json()["is_resolved"] is True
