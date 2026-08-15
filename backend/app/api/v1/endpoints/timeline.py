from fastapi import APIRouter, Depends, Request, Query
from typing import Optional, List
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from datetime import datetime
from app.core.dependencies import get_db, get_current_user, require_investigator_or_above
from app.services.audit_service import AuditService
from app.services.ai.digital_correlator import digital_correlator
from app.schemas.timeline import (
    CreateTimelineEventRequest, TimelineEventResponse,
    DigitalCorrelationRequest, CorrelationResponse
)
from app.core.exceptions import NotFoundException

router = APIRouter(prefix="/timeline", tags=["Timeline"])


@router.post("/case/{case_id}/events", response_model=TimelineEventResponse, status_code=201)
async def create_timeline_event(
    case_id: str,
    request: CreateTimelineEventRequest,
    req: Request,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_investigator_or_above())
):
    doc = {
        "case_id": case_id,
        "event_type": request.event_type.value,
        "title": request.title,
        "description": request.description,
        "event_time": request.event_time,
        "source": request.source,
        "evidence_ids": request.evidence_ids,
        "location": request.location,
        "is_anomaly": False,
        "confidence": request.confidence,
        "metadata": request.metadata,
        "created_by": str(current_user["_id"]),
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }

    result = await db.timeline_events.insert_one(doc)
    doc["id"] = str(result.inserted_id)

    audit = AuditService(db)
    await audit.log(
        user_id=str(current_user["_id"]),
        username=current_user["username"],
        action="CREATE_TIMELINE_EVENT",
        resource_type="timeline",
        resource_id=doc["id"],
        ip_address=req.client.host if req.client else None
    )
    return TimelineEventResponse(**doc)


@router.get("/case/{case_id}/events")
async def get_timeline_events(
    case_id: str,
    event_type: Optional[str] = Query(None),
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    query = {"case_id": case_id}
    if event_type:
        query["event_type"] = event_type

    cursor = db.timeline_events.find(query).sort("event_time", 1)
    events = []
    async for doc in cursor:
        doc["id"] = str(doc.pop("_id"))
        events.append(doc)
    return {"events": events, "total": len(events)}


@router.delete("/case/{case_id}/events/{event_id}", status_code=204)
async def delete_timeline_event(
    case_id: str,
    event_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_investigator_or_above())
):
    try:
        result = await db.timeline_events.delete_one({
            "_id": ObjectId(event_id),
            "case_id": case_id
        })
    except Exception:
        raise NotFoundException("Timeline event", event_id)
    if result.deleted_count == 0:
        raise NotFoundException("Timeline event", event_id)


@router.post("/case/{case_id}/correlate", response_model=CorrelationResponse)
async def correlate_digital_evidence(
    case_id: str,
    request: DigitalCorrelationRequest,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_investigator_or_above())
):
    result = await digital_correlator.correlate(request.model_dump())

    # Auto-create timeline events from correlation
    for event in result["unified_timeline"][:50]:
        try:
            event_time = datetime.fromisoformat(str(event["timestamp"]).replace("Z", "+00:00"))
        except Exception:
            continue

        await db.timeline_events.insert_one({
            "case_id": case_id,
            "event_type": "digital_evidence",
            "title": f"{event['event_type'].upper()}: {event['source']}",
            "description": event["description"],
            "event_time": event_time,
            "source": event["source"],
            "evidence_ids": [],
            "location": None,
            "is_anomaly": False,
            "confidence": 0.9,
            "metadata": {"correlation_source": event["event_type"]},
            "created_by": str(current_user["_id"]),
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        })

    await db.ai_analysis.insert_one({
        "case_id": case_id,
        "analysis_type": "digital_correlation",
        "result": result,
        "created_by": str(current_user["_id"]),
        "created_at": datetime.utcnow()
    })

    return CorrelationResponse(**result)
