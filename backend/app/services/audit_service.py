from typing import Optional, Dict, Any
from datetime import datetime
from motor.motor_asyncio import AsyncIOMotorDatabase
import structlog

logger = structlog.get_logger()


class AuditService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db

    async def log(
        self,
        user_id: str,
        username: str,
        action: str,
        resource_type: str,
        resource_id: Optional[str] = None,
        details: Optional[str] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
        status: str = "success",
        metadata: Optional[Dict[str, Any]] = None
    ):
        try:
            await self.db.audit_logs.insert_one({
                "user_id": user_id,
                "username": username,
                "action": action,
                "resource_type": resource_type,
                "resource_id": resource_id,
                "details": details,
                "ip_address": ip_address,
                "user_agent": user_agent,
                "status": status,
                "metadata": metadata or {},
                "created_at": datetime.utcnow()
            })
        except Exception as e:
            logger.error("Failed to write audit log", error=str(e))

    async def get_logs(
        self,
        page: int = 1,
        page_size: int = 50,
        user_id: Optional[str] = None,
        action: Optional[str] = None,
        resource_type: Optional[str] = None
    ):
        query = {}
        if user_id:
            query["user_id"] = user_id
        if action:
            query["action"] = {"$regex": action, "$options": "i"}
        if resource_type:
            query["resource_type"] = resource_type

        skip = (page - 1) * page_size
        total = await self.db.audit_logs.count_documents(query)

        cursor = self.db.audit_logs.find(query).sort("created_at", -1).skip(skip).limit(page_size)
        logs = []
        async for doc in cursor:
            doc["id"] = str(doc.pop("_id"))
            logs.append(doc)

        return {
            "logs": logs,
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size
        }
