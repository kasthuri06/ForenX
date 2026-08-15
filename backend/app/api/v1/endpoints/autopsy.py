from fastapi import APIRouter, Depends, Request, UploadFile, File, Form, BackgroundTasks
from fastapi.responses import JSONResponse
from typing import Optional
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.dependencies import get_db, get_current_user, require_investigator_or_above
from app.services.audit_service import AuditService
from app.services.file_service import file_service
from app.services.ai.autopsy_analyzer import autopsy_analyzer
from app.services.ai.tod_estimator import tod_estimator
from app.schemas.autopsy import AutopsyReportResponse, AutopsyListResponse, TimeOfDeathRequest, TimeOfDeathResponse
from app.core.exceptions import NotFoundException
from bson import ObjectId
from datetime import datetime
import os

router = APIRouter(prefix="/autopsy", tags=["Autopsy Analysis"])


async def _run_analysis(db: AsyncIOMotorDatabase, report_id: str, file_path: str, text: str):
    """Background task to run autopsy analysis."""
    import logging
    bg_logger = logging.getLogger("autopsy_analysis")
    try:
        await db.autopsy_reports.update_one(
            {"_id": ObjectId(report_id)},
            {"$set": {"status": "processing", "updated_at": datetime.utcnow()}}
        )

        full_path = str(file_service.get_full_path(file_path)) if file_path else ""
        bg_logger.info(f"[autopsy] Starting analysis for report {report_id}, file={full_path}")

        result = await autopsy_analyzer.analyze(text=text, file_path=full_path)

        bg_logger.info(
            f"[autopsy] Analysis done — ocr_applied={result['ocr_applied']}, "
            f"text_len={len(result.get('original_text', ''))}, "
            f"time={result.get('processing_time_seconds')}s"
        )

        await db.autopsy_reports.update_one(
            {"_id": ObjectId(report_id)},
            {"$set": {
                "status": "completed",
                "original_text": result["original_text"],
                "ocr_applied": result["ocr_applied"],
                "analysis": result["analysis"],
                "processing_time_seconds": result["processing_time_seconds"],
                "updated_at": datetime.utcnow()
            }}
        )

        # Update AI analysis count on case
        report = await db.autopsy_reports.find_one({"_id": ObjectId(report_id)})
        if report:
            await db.cases.update_one(
                {"_id": ObjectId(report["case_id"])},
                {"$inc": {"ai_analysis_count": 1}}
            )
    except Exception as e:
        import traceback
        bg_logger.error(
            f"[autopsy] Analysis FAILED for report {report_id}: {e}\n{traceback.format_exc()}"
        )
        await db.autopsy_reports.update_one(
            {"_id": ObjectId(report_id)},
            {"$set": {
                "status": "failed",
                "error_message": str(e),
                "updated_at": datetime.utcnow()
            }}
        )


@router.post("/case/{case_id}/upload", response_model=AutopsyReportResponse, status_code=201)
async def upload_autopsy_report(
    case_id: str,
    background_tasks: BackgroundTasks,
    file: Optional[UploadFile] = File(None),
    text_content: Optional[str] = Form(None),
    req: Request = None,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_investigator_or_above())
):
    if not file and not text_content:
        return JSONResponse(status_code=400, content={"detail": "Either file or text_content is required"})

    case = await db.cases.find_one({"_id": ObjectId(case_id)})
    if not case:
        raise NotFoundException("Case", case_id)

    file_path = ""
    file_name = "text_input.txt"
    original_text = text_content or ""

    if file:
        file_path, file_name, _, _ = await file_service.save_file(file, subfolder="autopsy")
        file_name = file.filename or file_name

    doc = {
        "case_id": case_id,
        "evidence_id": None,
        "file_name": file_name,
        "file_path": file_path,
        "original_text": original_text,
        "ocr_applied": False,
        "status": "pending",
        "analysis": None,
        "processing_time_seconds": None,
        "uploaded_by": str(current_user["_id"]),
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }

    result = await db.autopsy_reports.insert_one(doc)
    report_id = str(result.inserted_id)

    background_tasks.add_task(_run_analysis, db, report_id, file_path, original_text)

    doc["_id"] = result.inserted_id
    doc["id"] = report_id

    audit = AuditService(db)
    await audit.log(
        user_id=str(current_user["_id"]),
        username=current_user["username"],
        action="UPLOAD_AUTOPSY_REPORT",
        resource_type="autopsy_report",
        resource_id=report_id,
        ip_address=req.client.host if req and req.client else None
    )

    return AutopsyReportResponse(
        id=report_id,
        case_id=case_id,
        file_name=file_name,
        ocr_applied=False,
        status="pending",
        uploaded_by=str(current_user["_id"]),
        created_at=doc["created_at"],
        updated_at=doc["updated_at"]
    )


@router.get("/case/{case_id}", response_model=AutopsyListResponse)
async def list_autopsy_reports(
    case_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    cursor = db.autopsy_reports.find({"case_id": case_id}).sort("created_at", -1)
    reports = []
    async for doc in cursor:
        doc["id"] = str(doc.pop("_id"))
        reports.append(AutopsyReportResponse(**doc))
    return AutopsyListResponse(reports=reports, total=len(reports))


@router.get("/{report_id}", response_model=AutopsyReportResponse)
async def get_autopsy_report(
    report_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        doc = await db.autopsy_reports.find_one({"_id": ObjectId(report_id)})
    except Exception:
        raise NotFoundException("Autopsy report", report_id)
    if not doc:
        raise NotFoundException("Autopsy report", report_id)
    doc["id"] = str(doc.pop("_id"))
    return AutopsyReportResponse(**doc)


@router.post("/time-of-death", response_model=TimeOfDeathResponse)
async def estimate_time_of_death(
    request: TimeOfDeathRequest,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    result = tod_estimator.estimate(request)

    # Store in AI analysis collection
    await db.ai_analysis.insert_one({
        "case_id": request.case_id,
        "analysis_type": "time_of_death",
        "result": result,
        "created_by": str(current_user["_id"]),
        "created_at": datetime.utcnow()
    })

    return TimeOfDeathResponse(**result)
