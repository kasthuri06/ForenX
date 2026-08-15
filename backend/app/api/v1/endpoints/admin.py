from fastapi import APIRouter, Depends, Query, Request, Body, HTTPException
from typing import Optional
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.dependencies import get_db, get_current_user, require_admin
from app.services.audit_service import AuditService
from app.services.user_service import UserService

router = APIRouter(prefix="/admin", tags=["Administration"])


@router.get("/stats")
async def admin_stats(
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_admin()),
):
    svc = UserService(db)
    return await svc.get_stats()


@router.get("/users")
async def list_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: Optional[str] = Query(None),
    role: Optional[str] = Query(None),
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_admin()),
):
    svc = UserService(db)
    return await svc.list_users(page, page_size, search, role)


@router.get("/users/{user_id}")
async def get_user(
    user_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_admin()),
):
    svc = UserService(db)
    return await svc.get_user(user_id)


@router.put("/users/{user_id}")
async def update_user(
    user_id: str,
    req: Request,
    updates: dict = Body(...),
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_admin()),
):
    svc = UserService(db)
    user = await svc.update_user(user_id, updates)

    audit = AuditService(db)
    await audit.log(
        user_id=str(current_user["_id"]),
        username=current_user["username"],
        action="UPDATE_USER",
        resource_type="user",
        resource_id=user_id,
        ip_address=req.client.host if req.client else None,
    )
    return user


@router.delete("/users/{user_id}", status_code=204)
async def deactivate_user(
    user_id: str,
    req: Request,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_admin()),
):
    svc = UserService(db)
    await svc.deactivate_user(user_id, str(current_user["_id"]))

    audit = AuditService(db)
    await audit.log(
        user_id=str(current_user["_id"]),
        username=current_user["username"],
        action="DEACTIVATE_USER",
        resource_type="user",
        resource_id=user_id,
        ip_address=req.client.host if req.client else None,
    )


@router.get("/audit-logs")
async def get_audit_logs(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    user_id: Optional[str] = Query(None),
    action: Optional[str] = Query(None),
    resource_type: Optional[str] = Query(None),
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(require_admin()),
):
    audit = AuditService(db)
    return await audit.get_logs(page, page_size, user_id, action, resource_type)
