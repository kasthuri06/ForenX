from fastapi import APIRouter, Depends, Query, Request, HTTPException
from typing import Optional
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.dependencies import get_db, get_current_user, require_investigator_or_above, require_forensic_officer
from app.services.case_service import CaseService
from app.services.audit_service import AuditService
from app.schemas.case import CreateCaseRequest, UpdateCaseRequest, CaseResponse, CaseListResponse, RejectCaseRequest

router = APIRouter(prefix="/cases", tags=["Cases"])


@router.get("/dashboard/stats")
async def get_dashboard_stats(
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    service = CaseService(db)
    role = current_user.get("role", "")
    user_id = str(current_user["_id"])
    return await service.get_dashboard_stats(user_id=user_id, role=role)


@router.post("", response_model=CaseResponse, status_code=201)
async def create_case(
    request: CreateCaseRequest,
    req: Request,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_investigator_or_above())
):
    service = CaseService(db)
    case = await service.create_case(request, created_by=str(current_user["_id"]))

    audit = AuditService(db)
    await audit.log(
        user_id=str(current_user["_id"]),
        username=current_user["username"],
        action="CREATE_CASE",
        resource_type="case",
        resource_id=case["id"],
        details=f"Created case: {case['case_number']} - {case['title']}",
        ip_address=req.client.host if req.client else None
    )
    return CaseResponse(**case)


@router.get("", response_model=CaseListResponse)
async def list_cases(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    assigned_to: Optional[str] = Query(None),
    my_cases: bool = Query(False),
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    service = CaseService(db)
    role = current_user.get("role", "")
    user_id = str(current_user["_id"])

    # Investigators see only their own cases by default
    created_by = None
    if role == "investigator" or my_cases:
        created_by = user_id

    result = await service.list_cases(page, page_size, search, status, priority, assigned_to, created_by)
    return CaseListResponse(**result)


@router.get("/{case_id}", response_model=CaseResponse)
async def get_case(
    case_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    service = CaseService(db)
    case = await service.get_case(case_id)
    return CaseResponse(**case)


@router.put("/{case_id}", response_model=CaseResponse)
async def update_case(
    case_id: str,
    request: UpdateCaseRequest,
    req: Request,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_investigator_or_above())
):
    service = CaseService(db)
    case = await service.update_case(case_id, request)

    audit = AuditService(db)
    await audit.log(
        user_id=str(current_user["_id"]),
        username=current_user["username"],
        action="UPDATE_CASE",
        resource_type="case",
        resource_id=case_id,
        ip_address=req.client.host if req.client else None
    )
    return CaseResponse(**case)


@router.post("/{case_id}/submit", response_model=CaseResponse)
async def submit_case(
    case_id: str,
    req: Request,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_investigator_or_above())
):
    """Investigator submits case for forensic officer review."""
    service = CaseService(db)
    case = await service.submit_case(case_id)

    audit = AuditService(db)
    await audit.log(
        user_id=str(current_user["_id"]),
        username=current_user["username"],
        action="SUBMIT_CASE",
        resource_type="case",
        resource_id=case_id,
        details="Submitted case for forensic officer review",
        ip_address=req.client.host if req.client else None
    )
    return CaseResponse(**case)


@router.post("/{case_id}/approve", response_model=CaseResponse)
async def approve_case(
    case_id: str,
    req: Request,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_forensic_officer())
):
    """Forensic officer approves a case."""
    service = CaseService(db)
    case = await service.approve_case(case_id, officer_id=str(current_user["_id"]))

    audit = AuditService(db)
    await audit.log(
        user_id=str(current_user["_id"]),
        username=current_user["username"],
        action="APPROVE_CASE",
        resource_type="case",
        resource_id=case_id,
        details="Case approved by forensic officer",
        ip_address=req.client.host if req.client else None
    )
    return CaseResponse(**case)


@router.post("/{case_id}/reject", response_model=CaseResponse)
async def reject_case(
    case_id: str,
    request: RejectCaseRequest,
    req: Request,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_forensic_officer())
):
    """Forensic officer rejects a case with a reason."""
    service = CaseService(db)
    case = await service.reject_case(
        case_id,
        officer_id=str(current_user["_id"]),
        reason=request.rejection_reason
    )

    audit = AuditService(db)
    await audit.log(
        user_id=str(current_user["_id"]),
        username=current_user["username"],
        action="REJECT_CASE",
        resource_type="case",
        resource_id=case_id,
        details=f"Case rejected: {request.rejection_reason[:100]}",
        ip_address=req.client.host if req.client else None
    )
    return CaseResponse(**case)


@router.delete("/{case_id}", status_code=204)
async def delete_case(
    case_id: str,
    req: Request,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_investigator_or_above())
):
    service = CaseService(db)
    await service.delete_case(case_id)

    audit = AuditService(db)
    await audit.log(
        user_id=str(current_user["_id"]),
        username=current_user["username"],
        action="DELETE_CASE",
        resource_type="case",
        resource_id=case_id,
        ip_address=req.client.host if req.client else None
    )
