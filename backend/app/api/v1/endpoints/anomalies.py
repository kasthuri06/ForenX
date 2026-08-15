from fastapi import APIRouter, Depends, Request, Body
from typing import List
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.dependencies import get_db, get_current_user, require_investigator_or_above
from app.services.ai.anomaly_detector import AnomalyDetector
from app.services.audit_service import AuditService
from app.core.exceptions import NotFoundException
from bson import ObjectId
from datetime import datetime

router = APIRouter(prefix="/anomalies", tags=["Anomaly Detection"])


@router.post("/case/{case_id}/detect")
async def detect_anomalies(
    case_id: str,
    req: Request,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_investigator_or_above())
):
    detector = AnomalyDetector(db)
    anomalies = await detector.detect_anomalies(case_id, str(current_user["_id"]))

    audit = AuditService(db)
    await audit.log(
        user_id=str(current_user["_id"]),
        username=current_user["username"],
        action="DETECT_ANOMALIES",
        resource_type="anomaly",
        resource_id=case_id,
        details=f"Detected {len(anomalies)} anomalies",
        ip_address=req.client.host if req.client else None
    )

    return {
        "anomalies": anomalies,
        "total": len(anomalies),
        "case_id": case_id,
        "detected_at": datetime.utcnow()
    }


@router.get("/case/{case_id}")
async def get_anomalies(
    case_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    detector = AnomalyDetector(db)
    anomalies = await detector.get_anomalies(case_id)
    return {"anomalies": anomalies, "total": len(anomalies)}


@router.put("/{anomaly_id}/resolve")
async def resolve_anomaly(
    anomaly_id: str,
    resolution_notes: str = Body(..., embed=True),
    req: Request = None,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_investigator_or_above())
):
    detector = AnomalyDetector(db)
    anomaly = await detector.resolve_anomaly(anomaly_id, resolution_notes)

    audit = AuditService(db)
    await audit.log(
        user_id=str(current_user["_id"]),
        username=current_user["username"],
        action="RESOLVE_ANOMALY",
        resource_type="anomaly",
        resource_id=anomaly_id,
        ip_address=req.client.host if req and req.client else None
    )
    return anomaly
