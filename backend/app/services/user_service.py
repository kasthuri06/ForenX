from datetime import datetime
from typing import Optional, List, Dict, Any
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from app.core.security import get_password_hash
from app.core.exceptions import NotFoundException
import structlog

logger = structlog.get_logger()


class UserService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db

    def _doc_to_response(self, doc: dict) -> dict:
        doc = dict(doc)
        doc["id"] = str(doc.pop("_id"))
        doc.pop("hashed_password", None)
        return doc

    async def list_users(
        self,
        page: int = 1,
        page_size: int = 20,
        search: Optional[str] = None,
        role: Optional[str] = None,
    ) -> dict:
        query: dict = {}
        if search:
            query["$or"] = [
                {"username":  {"$regex": search, "$options": "i"}},
                {"full_name": {"$regex": search, "$options": "i"}},
                {"email":     {"$regex": search, "$options": "i"}},
            ]
        if role:
            query["role"] = role

        skip = (page - 1) * page_size
        total = await self.db.users.count_documents(query)
        cursor = self.db.users.find(query, {"hashed_password": 0}).skip(skip).limit(page_size)

        users = []
        async for doc in cursor:
            users.append(self._doc_to_response(doc))

        return {
            "users": users,
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
        }

    async def get_user(self, user_id: str) -> dict:
        try:
            doc = await self.db.users.find_one(
                {"_id": ObjectId(user_id)}, {"hashed_password": 0}
            )
        except Exception:
            raise NotFoundException("User", user_id)
        if not doc:
            raise NotFoundException("User", user_id)
        return self._doc_to_response(doc)

    async def update_user(self, user_id: str, updates: Dict[str, Any]) -> dict:
        allowed = {"role", "is_active", "full_name", "department", "badge_number"}
        update_data = {k: v for k, v in updates.items() if k in allowed and v is not None}

        if "password" in updates and updates["password"]:
            update_data["hashed_password"] = get_password_hash(updates["password"])

        update_data["updated_at"] = datetime.utcnow()

        try:
            result = await self.db.users.update_one(
                {"_id": ObjectId(user_id)}, {"$set": update_data}
            )
        except Exception:
            raise NotFoundException("User", user_id)

        if result.matched_count == 0:
            raise NotFoundException("User", user_id)

        return await self.get_user(user_id)

    async def deactivate_user(self, user_id: str, current_user_id: str) -> None:
        if user_id == current_user_id:
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="Cannot deactivate your own account")

        try:
            await self.db.users.update_one(
                {"_id": ObjectId(user_id)},
                {"$set": {"is_active": False, "updated_at": datetime.utcnow()}}
            )
        except Exception:
            raise NotFoundException("User", user_id)

    async def get_stats(self) -> Dict[str, Any]:
        total_users  = await self.db.users.count_documents({})
        active_users = await self.db.users.count_documents({"is_active": True})
        total_cases  = await self.db.cases.count_documents({})
        total_evidence = await self.db.evidence.count_documents({})
        total_ai     = await self.db.ai_analysis.count_documents({})
        total_reports = await self.db.reports.count_documents({})
        total_anomalies = await self.db.anomalies.count_documents({})

        role_pipeline = [{"$group": {"_id": "$role", "count": {"$sum": 1}}}]
        roles: dict = {}
        async for doc in self.db.users.aggregate(role_pipeline):
            roles[doc["_id"]] = doc["count"]

        return {
            "total_users": total_users,
            "active_users": active_users,
            "total_cases": total_cases,
            "total_evidence": total_evidence,
            "total_ai_analyses": total_ai,
            "total_reports": total_reports,
            "total_anomalies": total_anomalies,
            "users_by_role": roles,
        }
