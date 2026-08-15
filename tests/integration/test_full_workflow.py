"""
Integration tests for the full ForensicAI investigation workflow.
Tests the end-to-end flow from case creation to report generation.
"""

import pytest
import asyncio
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../backend'))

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
async def auth_token(client: AsyncClient):
    # Register + login
    await client.post("/api/v1/auth/register", json={
        "username": "workflow_test_admin",
        "email": "workflow@test.com",
        "full_name": "Workflow Tester",
        "password": "WorkFlow@123",
        "role": "administrator"
    })
    res = await client.post("/api/v1/auth/login", json={
        "username": "workflow_test_admin",
        "password": "WorkFlow@123"
    })
    return res.json()["access_token"]


@pytest.fixture(scope="module")
async def headers(auth_token):
    return {"Authorization": f"Bearer {auth_token}"}


@pytest.mark.asyncio
async def test_full_investigation_workflow(client: AsyncClient, headers: dict):
    """
    Tests the complete investigation workflow:
    1. Create case
    2. Upload evidence
    3. Upload autopsy report (text mode)
    4. Detect anomalies
    5. Calculate risk score
    6. Generate report
    7. Verify dashboard stats
    """

    # Step 1: Create case
    case_res = await client.post("/api/v1/cases", json={
        "title": "Integration Test Homicide Case",
        "description": "Complete end-to-end integration test for the forensic AI workflow system",
        "priority": "high",
        "victim_info": {
            "full_name": "Integration Test Victim",
            "age": 40,
            "gender": "male"
        },
        "incident_location": {
            "address": "123 Test Street",
            "city": "Test City",
            "country": "USA"
        }
    }, headers=headers)

    assert case_res.status_code == 201
    case = case_res.json()
    case_id = case["id"]
    assert case["priority"] == "high"
    assert case["status"] == "open"

    # Step 2: Upload text evidence
    import io
    ev_res = await client.post(
        f"/api/v1/evidence/case/{case_id}",
        files={"file": ("witness_statement.txt", io.BytesIO(b"Witness saw a blue car near the scene at 10pm. Heard shouting."), "text/plain")},
        data={"title": "Witness Statement", "description": "First witness account", "tags": '["witness", "verbal"]'},
        headers=headers
    )
    assert ev_res.status_code == 201
    evidence = ev_res.json()
    assert evidence["case_id"] == case_id

    # Step 3: Upload autopsy report (text input)
    autopsy_res = await client.post(
        f"/api/v1/autopsy/case/{case_id}/upload",
        data={
            "text_content": """
AUTOPSY REPORT - Integration Test
Case: INT-2024-001
Victim: Integration Test Victim, Male, 40 years
Pathologist: Dr. Test

CAUSE OF DEATH: Subdural hematoma due to blunt force trauma
MANNER OF DEATH: Homicide

EXTERNAL EXAMINATION:
Multiple contusions on posterior cranium, 3x2 cm each.
Rigor mortis: partially resolved.
Livor mortis: fixed, posterior distribution.

TOXICOLOGY:
Blood alcohol: 0.08 g/dL (legally impaired)
No illicit substances detected.

ESTIMATED PMI: 10-14 hours prior to discovery.

CONCLUSIONS:
Death resulted from severe blunt force trauma to the head.
Injuries are consistent with repeated blows from a blunt instrument.
Pattern suggests homicide.
"""
        },
        headers=headers
    )
    assert autopsy_res.status_code == 201
    autopsy = autopsy_res.json()
    assert autopsy["case_id"] == case_id
    assert autopsy["status"] == "pending"

    # Step 4: Add timeline event
    from datetime import datetime, timedelta
    tl_res = await client.post(
        f"/api/v1/timeline/case/{case_id}/events",
        json={
            "event_type": "investigation_action",
            "title": "Initial scene inspection",
            "description": "Officers arrived and secured the scene",
            "event_time": (datetime.utcnow() - timedelta(hours=8)).isoformat(),
            "source": "Officer Report",
            "confidence": 1.0
        },
        headers=headers
    )
    assert tl_res.status_code == 201

    # Step 5: Detect anomalies
    anomaly_res = await client.post(f"/api/v1/anomalies/case/{case_id}/detect", headers=headers)
    assert anomaly_res.status_code == 200
    anomaly_data = anomaly_res.json()
    assert "total" in anomaly_data
    assert "anomalies" in anomaly_data

    # Step 6: Calculate risk score
    risk_res = await client.post(f"/api/v1/risk/case/{case_id}/calculate", headers=headers)
    assert risk_res.status_code == 200
    risk = risk_res.json()
    assert "overall_score" in risk
    assert 0 <= risk["overall_score"] <= 100
    assert risk["risk_level"] in ("low", "medium", "high", "critical")
    assert len(risk["factors"]) > 0
    assert len(risk["recommendations"]) > 0

    # Step 7: Verify risk score retrieval
    risk_get = await client.get(f"/api/v1/risk/case/{case_id}", headers=headers)
    assert risk_get.status_code == 200

    # Step 8: Get timeline
    tl_get = await client.get(f"/api/v1/timeline/case/{case_id}/events", headers=headers)
    assert tl_get.status_code == 200
    assert tl_get.json()["total"] >= 1

    # Step 9: Get anomalies list
    an_get = await client.get(f"/api/v1/anomalies/case/{case_id}", headers=headers)
    assert an_get.status_code == 200

    # Step 10: Generate report
    report_res = await client.post(
        f"/api/v1/reports/case/{case_id}/generate-sync",
        headers=headers
    )
    assert report_res.status_code == 200

    # Step 11: List reports
    reports_list = await client.get(f"/api/v1/reports/case/{case_id}", headers=headers)
    assert reports_list.status_code == 200

    # Step 12: Dashboard stats updated
    stats_res = await client.get("/api/v1/cases/dashboard/stats", headers=headers)
    assert stats_res.status_code == 200
    stats = stats_res.json()
    assert stats["total_cases"] >= 1

    print(f"\n✅ Full workflow integration test passed!")
    print(f"   Case ID: {case_id}")
    print(f"   Risk Score: {risk['overall_score']:.1f}/100 ({risk['risk_level']})")
    print(f"   Anomalies detected: {anomaly_data['total']}")
