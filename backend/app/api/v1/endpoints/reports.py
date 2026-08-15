from fastapi import APIRouter, Depends, Request, BackgroundTasks
from fastapi.responses import FileResponse
from typing import List
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from pathlib import Path
from app.core.dependencies import get_db, get_current_user, require_investigator_or_above
from app.services.report_generator import ReportGenerator
from app.services.audit_service import AuditService
from app.core.exceptions import NotFoundException

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.post("/case/{case_id}/generate", status_code=202)
async def generate_report(
    case_id: str,
    background_tasks: BackgroundTasks,
    req: Request,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_investigator_or_above())
):
    generator = ReportGenerator(db)

    async def _generate():
        await generator.generate_case_report(case_id, str(current_user["_id"]))

    background_tasks.add_task(_generate)

    audit = AuditService(db)
    await audit.log(
        user_id=str(current_user["_id"]),
        username=current_user["username"],
        action="GENERATE_REPORT",
        resource_type="report",
        resource_id=case_id,
        ip_address=req.client.host if req.client else None
    )

    return {"message": "Report generation started", "case_id": case_id}


@router.post("/case/{case_id}/generate-sync")
async def generate_report_sync(
    case_id: str,
    req: Request,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_investigator_or_above())
):
    generator = ReportGenerator(db)
    report = await generator.generate_case_report(case_id, str(current_user["_id"]))
    return report


@router.get("/case/{case_id}")
async def list_reports(
    case_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    cursor = db.reports.find({"case_id": case_id}).sort("created_at", -1)
    reports = []
    async for doc in cursor:
        doc["id"] = str(doc.pop("_id"))
        reports.append(doc)
    return {"reports": reports, "total": len(reports)}


@router.get("/{report_id}/download")
async def download_report(
    report_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        doc = await db.reports.find_one({"_id": ObjectId(report_id)})
    except Exception:
        raise NotFoundException("Report", report_id)
    if not doc:
        raise NotFoundException("Report", report_id)

    file_path = Path("uploads") / doc["file_path"]
    if not file_path.exists():
        raise NotFoundException("Report file")

    return FileResponse(
        path=str(file_path),
        filename=doc["file_name"],
        media_type="application/pdf"
    )
