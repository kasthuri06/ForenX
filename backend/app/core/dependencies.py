from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional
from app.core.security import verify_access_token
from app.db.database import get_database
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId

security = HTTPBearer()


async def get_db() -> AsyncIOMotorDatabase:
    return await get_database()


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    payload = verify_access_token(credentials.credentials)
    if not payload:
        raise credentials_exception

    user_id = payload.get("sub")
    if not user_id:
        raise credentials_exception

    user = await db.users.find_one({"_id": ObjectId(user_id), "is_active": True})
    if not user:
        raise credentials_exception

    return user


async def get_current_active_user(current_user=Depends(get_current_user)):
    if not current_user.get("is_active", False):
        raise HTTPException(status_code=400, detail="Inactive user")
    return current_user


def require_roles(*roles: str):
    async def role_checker(current_user=Depends(get_current_user)):
        user_role = current_user.get("role", "")
        if user_role not in roles and user_role != "administrator":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Required roles: {', '.join(roles)}"
            )
        return current_user
    return role_checker


def require_admin():
    return require_roles("administrator")


def require_investigator_or_above():
    return require_roles("administrator", "investigator", "forensic_expert", "forensic_officer")


def require_forensic_expert_or_above():
    return require_roles("administrator", "forensic_expert", "forensic_officer")


def require_forensic_officer():
    return require_roles("administrator", "forensic_officer")
