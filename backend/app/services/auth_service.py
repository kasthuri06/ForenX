from datetime import datetime, timedelta
from typing import Optional, Dict, Any
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from app.core.security import (
    verify_password, get_password_hash,
    create_access_token, create_refresh_token, verify_refresh_token
)
from app.core.config import settings
from app.schemas.auth import RegisterRequest, LoginRequest, UserResponse
from app.core.exceptions import UnauthorizedException, ValidationException
import structlog

logger = structlog.get_logger()


def _serialize_user(doc: dict) -> dict:
    doc["id"] = str(doc.pop("_id"))
    return doc


class AuthService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db

    async def register(self, request: RegisterRequest) -> Dict[str, Any]:
        # Check existing
        existing = await self.db.users.find_one({
            "$or": [{"email": request.email}, {"username": request.username}]
        })
        if existing:
            if existing.get("email") == request.email:
                raise ValidationException("Email already registered")
            raise ValidationException("Username already taken")

        user_doc = {
            "username": request.username,
            "email": request.email,
            "full_name": request.full_name,
            "hashed_password": get_password_hash(request.password),
            "role": request.role.value,
            "is_active": True,
            "department": request.department,
            "badge_number": request.badge_number,
            "profile_image": None,
            "last_login": None,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }

        result = await self.db.users.insert_one(user_doc)
        user_doc["_id"] = result.inserted_id
        user = _serialize_user(user_doc)
        logger.info("User registered", username=request.username, role=request.role)
        return user

    async def login(self, request: LoginRequest) -> Dict[str, Any]:
        user = await self.db.users.find_one({"username": request.username})
        if not user or not verify_password(request.password, user["hashed_password"]):
            raise UnauthorizedException("Invalid username or password")

        if not user.get("is_active", True):
            raise UnauthorizedException("Account is disabled")

        await self.db.users.update_one(
            {"_id": user["_id"]},
            {"$set": {"last_login": datetime.utcnow()}}
        )

        user_id = str(user["_id"])
        access_token = create_access_token({"sub": user_id, "role": user["role"]})
        refresh_token = create_refresh_token({"sub": user_id})

        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer",
            "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            "user": {
                "id": user_id,
                "username": user["username"],
                "email": user["email"],
                "full_name": user["full_name"],
                "role": user["role"],
                "department": user.get("department"),
                "badge_number": user.get("badge_number"),
                "is_active": user["is_active"],
                "profile_image": user.get("profile_image")
            }
        }

    async def refresh_tokens(self, refresh_token: str) -> Dict[str, Any]:
        payload = verify_refresh_token(refresh_token)
        if not payload:
            raise UnauthorizedException("Invalid or expired refresh token")

        user_id = payload.get("sub")
        user = await self.db.users.find_one({"_id": ObjectId(user_id), "is_active": True})
        if not user:
            raise UnauthorizedException("User not found or inactive")

        new_access = create_access_token({"sub": user_id, "role": user["role"]})
        new_refresh = create_refresh_token({"sub": user_id})

        return {
            "access_token": new_access,
            "refresh_token": new_refresh,
            "token_type": "bearer",
            "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
        }

    async def get_user_by_id(self, user_id: str) -> Optional[Dict[str, Any]]:
        user = await self.db.users.find_one({"_id": ObjectId(user_id)})
        if user:
            return _serialize_user(user)
        return None
