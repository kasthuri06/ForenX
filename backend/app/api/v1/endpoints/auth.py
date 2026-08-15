from fastapi import APIRouter, Depends, Request, HTTPException
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.dependencies import get_db, get_current_user
from app.services.auth_service import AuthService
from app.services.audit_service import AuditService
from app.schemas.auth import (
    RegisterRequest, LoginRequest, TokenResponse,
    RefreshTokenRequest, UserResponse, ChangePasswordRequest
)
from app.core.security import verify_password, get_password_hash
from bson import ObjectId
from datetime import datetime

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=UserResponse, status_code=201)
async def register(
    request: RegisterRequest,
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    service = AuthService(db)
    user = await service.register(request)
    return UserResponse(**user)


@router.post("/login", response_model=TokenResponse)
async def login(
    request_data: LoginRequest,
    req: Request,
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    service = AuthService(db)
    result = await service.login(request_data)
    audit = AuditService(db)
    await audit.log(
        user_id=result["user"]["id"],
        username=result["user"]["username"],
        action="LOGIN",
        resource_type="auth",
        ip_address=req.client.host if req.client else None,
        user_agent=req.headers.get("user-agent")
    )
    return TokenResponse(**result)


@router.post("/refresh")
async def refresh_token(
    request: RefreshTokenRequest,
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    service = AuthService(db)
    result = await service.refresh_tokens(request.refresh_token)
    return result


@router.post("/logout")
async def logout(
    req: Request,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    audit = AuditService(db)
    await audit.log(
        user_id=str(current_user["_id"]),
        username=current_user["username"],
        action="LOGOUT",
        resource_type="auth",
        ip_address=req.client.host if req.client else None
    )
    return {"message": "Logged out successfully"}


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=str(current_user["_id"]),
        username=current_user["username"],
        email=current_user["email"],
        full_name=current_user["full_name"],
        role=current_user["role"],
        department=current_user.get("department"),
        badge_number=current_user.get("badge_number"),
        is_active=current_user["is_active"],
        profile_image=current_user.get("profile_image")
    )


@router.put("/change-password")
async def change_password(
    request: ChangePasswordRequest,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    if not verify_password(request.current_password, current_user["hashed_password"]):
        raise HTTPException(status_code=400, detail="Current password is incorrect")

    new_hash = get_password_hash(request.new_password)
    await db.users.update_one(
        {"_id": current_user["_id"]},
        {"$set": {"hashed_password": new_hash, "updated_at": datetime.utcnow()}}
    )

    audit = AuditService(db)
    await audit.log(
        user_id=str(current_user["_id"]),
        username=current_user["username"],
        action="CHANGE_PASSWORD",
        resource_type="auth"
    )
    return {"message": "Password changed successfully"}
