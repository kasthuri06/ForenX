from datetime import datetime
from typing import Optional, List, Dict, Any
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from fastapi import UploadFile
from app.services.file_service import file_service
from app.models.evidence import EvidenceType
from app.core.exceptions import NotFoundException
import mimetypes
import structlog

logger = structlog.get_logger()

MIME_TO_TYPE = {
    "application/pdf": EvidenceType.PDF,
    "image/jpeg": EvidenceType.IMAGE,
    "image/png": EvidenceType.IMAGE,
    "image/gif": EvidenceType.IMAGE,
    "text/plain": EvidenceType.TEXT,
    "text/csv": EvidenceType.CSV,
    "application/csv": EvidenceType.CSV,
}


def _infer_evidence_type(mime_type: str, filename: str) -> EvidenceType:
    if mime_type in MIME_TO_TYPE:
        return MIME_TO_TYPE[mime_type]
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext == "pdf":
        return EvidenceType.PDF
    if ext in ("jpg", "jpeg", "png", "gif", "bmp"):
        return EvidenceType.IMAGE
    if ext == "csv":
        return EvidenceType.CSV
    if ext == "txt":
        return EvidenceType.TEXT
    return EvidenceType.OTHER


class EvidenceService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db

    def _doc_to_response(self, doc: dict, uploader_name: str = None) -> dict:
        doc["id"] = str(doc.pop("_id"))
        doc["uploader_name"] = uploader_name
        return doc

    async def upload_evidence(
        self,
        case_id: str,
        file: UploadFile,
        title: str,
        description: Optional[str],
        tags: List[str],
        uploaded_by: str
    ) -> dict:
        # Verify case exists
        case = await self.db.cases.find_one({"_id": ObjectId(case_id)})
        if not case:
            raise NotFoundException("Case", case_id)

        file_path, file_name, file_size, mime_type = await file_service.save_file(
            file, subfolder="evidence"
        )

        ev_type = _infer_evidence_type(mime_type, file_name)

        doc = {
            "case_id": case_id,
            "title": title,
            "description": description,
            "evidence_type": ev_type.value,
            "file_name": file.filename or file_name,
            "file_path": file_path,
            "file_size": file_size,
            "mime_type": mime_type,
            "status": "pending",
            "uploaded_by": uploaded_by,
            "extracted_text": None,
            "metadata": {},
            "tags": tags,
            "chain_of_custody": [
                {
                    "action": "uploaded",
                    "by": uploaded_by,
                    "timestamp": datetime.utcnow().isoformat()
                }
            ],
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }

        result = await self.db.evidence.insert_one(doc)
        doc["_id"] = result.inserted_id

        # Update evidence count on case
        await self.db.cases.update_one(
            {"_id": ObjectId(case_id)},
            {"$inc": {"evidence_count": 1}}
        )

        uploader = await self.db.users.find_one({"_id": ObjectId(uploaded_by)})
        return self._doc_to_response(dict(doc), uploader["full_name"] if uploader else None)

    async def get_evidence(self, evidence_id: str) -> dict:
        try:
            doc = await self.db.evidence.find_one({"_id": ObjectId(evidence_id)})
        except Exception:
            raise NotFoundException("Evidence", evidence_id)
        if not doc:
            raise NotFoundException("Evidence", evidence_id)

        uploader = await self.db.users.find_one({"_id": ObjectId(doc["uploaded_by"])})
        return self._doc_to_response(dict(doc), uploader["full_name"] if uploader else None)

    async def list_evidence(
        self,
        case_id: str,
        page: int = 1,
        page_size: int = 20,
        evidence_type: Optional[str] = None,
        search: Optional[str] = None
    ) -> dict:
        query = {"case_id": case_id}
        if evidence_type:
            query["evidence_type"] = evidence_type
        if search:
            query["$or"] = [
                {"title": {"$regex": search, "$options": "i"}},
                {"description": {"$regex": search, "$options": "i"}}
            ]

        skip = (page - 1) * page_size
        total = await self.db.evidence.count_documents(query)
        cursor = self.db.evidence.find(query).sort("created_at", -1).skip(skip).limit(page_size)

        items = []
        async for doc in cursor:
            uploader = await self.db.users.find_one({"_id": ObjectId(doc["uploaded_by"])})
            items.append(self._doc_to_response(dict(doc), uploader["full_name"] if uploader else None))

        return {
            "evidence": items,
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size
        }

    async def delete_evidence(self, evidence_id: str) -> bool:
        try:
            doc = await self.db.evidence.find_one({"_id": ObjectId(evidence_id)})
        except Exception:
            raise NotFoundException("Evidence", evidence_id)
        if not doc:
            raise NotFoundException("Evidence", evidence_id)

        await file_service.delete_file(doc["file_path"])
        result = await self.db.evidence.delete_one({"_id": ObjectId(evidence_id)})

        if result.deleted_count:
            await self.db.cases.update_one(
                {"_id": ObjectId(doc["case_id"])},
                {"$inc": {"evidence_count": -1}}
            )
        return result.deleted_count > 0
