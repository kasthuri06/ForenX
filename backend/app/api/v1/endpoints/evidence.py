from fastapi import APIRouter, Depends, Query, Request, UploadFile, File, Form
from fastapi.responses import FileResponse
from typing import Optional, List
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.dependencies import get_db, get_current_user, require_investigator_or_above
from app.services.evidence_service import EvidenceService
from app.services.audit_service import AuditService
from app.services.file_service import file_service
from app.schemas.evidence import EvidenceResponse, EvidenceListResponse
from app.core.exceptions import NotFoundException
from pathlib import Path
import json

router = APIRouter(prefix="/evidence", tags=["Evidence"])


@router.post("/case/{case_id}", response_model=EvidenceResponse, status_code=201)
async def upload_evidence(
    case_id: str,
    file: UploadFile = File(...),
    title: str = Form(...),
    description: Optional[str] = Form(None),
    tags: str = Form("[]"),
    req: Request = None,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_investigator_or_above())
):
    try:
        tags_list = json.loads(tags)
    except Exception:
        tags_list = []

    service = EvidenceService(db)
    evidence = await service.upload_evidence(
        case_id=case_id,
        file=file,
        title=title,
        description=description,
        tags=tags_list,
        uploaded_by=str(current_user["_id"])
    )

    audit = AuditService(db)
    await audit.log(
        user_id=str(current_user["_id"]),
        username=current_user["username"],
        action="UPLOAD_EVIDENCE",
        resource_type="evidence",
        resource_id=evidence["id"],
        details=f"Uploaded evidence: {evidence['title']} for case {case_id}",
        ip_address=req.client.host if req and req.client else None
    )
    return EvidenceResponse(**evidence)


@router.get("/case/{case_id}", response_model=EvidenceListResponse)
async def list_evidence(
    case_id: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    evidence_type: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    service = EvidenceService(db)
    result = await service.list_evidence(case_id, page, page_size, evidence_type, search)
    return EvidenceListResponse(**result)


@router.get("/{evidence_id}", response_model=EvidenceResponse)
async def get_evidence(
    evidence_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    service = EvidenceService(db)
    evidence = await service.get_evidence(evidence_id)
    return EvidenceResponse(**evidence)


@router.get("/{evidence_id}/download")
async def download_evidence(
    evidence_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    service = EvidenceService(db)
    evidence = await service.get_evidence(evidence_id)
    full_path = file_service.get_full_path(evidence["file_path"])
    if not full_path.exists():
        raise NotFoundException("Evidence file")
    return FileResponse(
        path=str(full_path),
        filename=evidence["file_name"],
        media_type=evidence["mime_type"]
    )


@router.delete("/{evidence_id}", status_code=204)
async def delete_evidence(
    evidence_id: str,
    req: Request,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_investigator_or_above())
):
    service = EvidenceService(db)
    await service.delete_evidence(evidence_id)

    audit = AuditService(db)
    await audit.log(
        user_id=str(current_user["_id"]),
        username=current_user["username"],
        action="DELETE_EVIDENCE",
        resource_type="evidence",
        resource_id=evidence_id,
        ip_address=req.client.host if req.client else None
    )
