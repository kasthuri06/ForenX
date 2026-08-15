import pytest
from datetime import datetime, timedelta
from httpx import AsyncClient


async def _create_case(client, headers):
    res = await client.post("/api/v1/cases", json={
        "title": "Timeline/Chat Test Case",
        "description": "Case for timeline and chat integration testing",
        "priority": "medium"
    }, headers=headers)
    return res.json()["id"]


@pytest.mark.asyncio
async def test_create_timeline_event(async_client: AsyncClient, auth_headers: dict):
    case_id = await _create_case(async_client, auth_headers)
    event_time = (datetime.utcnow() - timedelta(hours=10)).isoformat()

    res = await async_client.post(
        f"/api/v1/timeline/case/{case_id}/events",
        json={
            "event_type": "investigation_action",
            "title": "Scene secured",
            "description": "Officers arrived and secured the perimeter",
            "event_time": event_time,
            "source": "Officer Report #42",
            "confidence": 1.0
        },
        headers=auth_headers
    )
    assert res.status_code == 201
    data = res.json()
    assert data["case_id"] == case_id
    assert data["event_type"] == "investigation_action"
    assert data["title"] == "Scene secured"


@pytest.mark.asyncio
async def test_list_timeline_events(async_client: AsyncClient, auth_headers: dict):
    case_id = await _create_case(async_client, auth_headers)
    res = await async_client.get(
        f"/api/v1/timeline/case/{case_id}/events",
        headers=auth_headers
    )
    assert res.status_code == 200
    data = res.json()
    assert "events" in data
    assert "total" in data


@pytest.mark.asyncio
async def test_timeline_filter_by_type(async_client: AsyncClient, auth_headers: dict):
    case_id = await _create_case(async_client, auth_headers)
    event_time = (datetime.utcnow() - timedelta(hours=5)).isoformat()

    await async_client.post(
        f"/api/v1/timeline/case/{case_id}/events",
        json={
            "event_type": "cctv_footage",
            "title": "CCTV event",
            "description": "Camera captured suspect",
            "event_time": event_time,
            "source": "Camera 3",
        },
        headers=auth_headers
    )

    res = await async_client.get(
        f"/api/v1/timeline/case/{case_id}/events?event_type=cctv_footage",
        headers=auth_headers
    )
    assert res.status_code == 200
    events = res.json()["events"]
    assert all(e["event_type"] == "cctv_footage" for e in events)


@pytest.mark.asyncio
async def test_digital_correlation(async_client: AsyncClient, auth_headers: dict):
    case_id = await _create_case(async_client, auth_headers)
    base_time = datetime.utcnow() - timedelta(hours=12)

    res = await async_client.post(
        f"/api/v1/timeline/case/{case_id}/correlate",
        json={
            "case_id": case_id,
            "cctv_timestamps": [
                {"timestamp": base_time.isoformat(), "location": "Building A", "description": "Person enters"},
                {"timestamp": (base_time + timedelta(hours=1)).isoformat(), "location": "Building B", "description": "Person exits"},
            ],
            "gps_logs": [
                {"timestamp": (base_time + timedelta(minutes=30)).isoformat(), "lat": "40.7128", "lng": "-74.0060", "description": "Location fix"},
            ],
            "call_logs": [],
            "mobile_metadata": [],
            "location_history": []
        },
        headers=auth_headers
    )
    assert res.status_code == 200
    data = res.json()
    assert "unified_timeline" in data
    assert "missing_intervals" in data
    assert "suspicious_movements" in data
    assert "summary" in data
    assert len(data["unified_timeline"]) >= 2


@pytest.mark.asyncio
async def test_chat_message(async_client: AsyncClient, auth_headers: dict):
    case_id = await _create_case(async_client, auth_headers)

    res = await async_client.post(
        f"/api/v1/chat/case/{case_id}",
        json={"message": "What is the current status of this case?"},
        headers=auth_headers
    )
    assert res.status_code == 200
    data = res.json()
    assert "response" in data
    assert "session_id" in data
    assert "confidence" in data
    assert 0 <= data["confidence"] <= 1
    assert isinstance(data["sources"], list)


@pytest.mark.asyncio
async def test_chat_session_continuity(async_client: AsyncClient, auth_headers: dict):
    case_id = await _create_case(async_client, auth_headers)
    import uuid
    session_id = str(uuid.uuid4())

    # First message
    res1 = await async_client.post(
        f"/api/v1/chat/case/{case_id}",
        json={"message": "What is the priority?", "session_id": session_id},
        headers=auth_headers
    )
    assert res1.json()["session_id"] == session_id

    # Second message — same session
    res2 = await async_client.post(
        f"/api/v1/chat/case/{case_id}",
        json={"message": "Tell me more", "session_id": session_id},
        headers=auth_headers
    )
    assert res2.json()["session_id"] == session_id

    # History should have both exchanges
    history = await async_client.get(
        f"/api/v1/chat/case/{case_id}/history?session_id={session_id}",
        headers=auth_headers
    )
    assert history.status_code == 200
    msgs = history.json().get("messages", [])
    assert len(msgs) >= 2
