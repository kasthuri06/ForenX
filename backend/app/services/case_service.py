from datetime import datetime
from typing import Optional, List, Dict, Any
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from app.schemas.case import CreateCaseRequest, UpdateCaseRequest, CaseResponse, CaseListResponse
from app.core.exceptions import NotFoundException
import structlog

logger = structlog.get_logger()


def _generate_case_number(counter: int) -> str:
    year = datetime.utcnow().year
    return f"CASE-{year}-{counter:05d}"


async def _enrich_case(db: AsyncIOMotorDatabase, doc: dict) -> dict:
    doc = dict(doc)
    doc["id"] = str(doc.pop("_id"))

    # Stringify ObjectId fields
    for field in ("assigned_investigator_id", "created_by", "approved_by", "rejected_by"):
        if field in doc and doc[field]:
            doc[field] = str(doc[field])

    # Lookup names
    async def _get_name(user_id: str) -> Optional[str]:
        if not user_id:
            return None
        try:
            user = await db.users.find_one({"_id": ObjectId(str(user_id))})
            return user["full_name"] if user else None
        except Exception:
            return None

    doc["assigned_investigator_name"] = await _get_name(doc.get("assigned_investigator_id"))
    doc["created_by_name"] = await _get_name(doc.get("created_by"))
    doc["approved_by_name"] = await _get_name(doc.get("approved_by"))
    doc["rejected_by_name"] = await _get_name(doc.get("rejected_by"))

    return doc


class CaseService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db

    async def _get_next_case_number(self) -> str:
        counter = await self.db.counters.find_one_and_update(
            {"_id": "case_number"},
            {"$inc": {"seq": 1}},
            upsert=True,
            return_document=True
        )
        return _generate_case_number(counter["seq"])

    async def create_case(self, request: CreateCaseRequest, created_by: str) -> dict:
        case_number = await self._get_next_case_number()
        case_doc = {
            "case_number": case_number,
            "title": request.title,
            "description": request.description,
            "status": "pending",  # Always PENDING on creation
            "priority": request.priority.value,
            "victim_info": request.victim_info.model_dump() if request.victim_info else None,
            "incident_location": request.incident_location.model_dump() if request.incident_location else None,
            "incident_date": request.incident_date,
            "assigned_investigator_id": request.assigned_investigator_id,
            "created_by": created_by,
            "tags": request.tags,
            "risk_score": None,
            "ai_analysis_count": 0,
            "evidence_count": 0,
            # Approval fields
            "approved_by": None,
            "approved_at": None,
            "rejected_by": None,
            "rejected_at": None,
            "rejection_reason": None,
            "submitted_at": datetime.utcnow(),
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow(),
            "closed_at": None,
        }

        result = await self.db.cases.insert_one(case_doc)
        case_doc["_id"] = result.inserted_id
        return await _enrich_case(self.db, case_doc)

    async def get_case(self, case_id: str) -> dict:
        try:
            doc = await self.db.cases.find_one({"_id": ObjectId(case_id)})
        except Exception:
            raise NotFoundException("Case", case_id)
        if not doc:
            raise NotFoundException("Case", case_id)
        return await _enrich_case(self.db, doc)

    async def update_case(self, case_id: str, request: UpdateCaseRequest) -> dict:
        try:
            existing = await self.db.cases.find_one({"_id": ObjectId(case_id)})
        except Exception:
            raise NotFoundException("Case", case_id)
        if not existing:
            raise NotFoundException("Case", case_id)

        update_data = {"updated_at": datetime.utcnow()}
        req_dict = request.model_dump(exclude_unset=True, exclude_none=True)

        for key, value in req_dict.items():
            if key in ("victim_info", "incident_location") and value:
                update_data[key] = value
            elif key == "priority":
                update_data[key] = value.value if hasattr(value, "value") else value
            else:
                update_data[key] = value

        await self.db.cases.update_one({"_id": ObjectId(case_id)}, {"$set": update_data})
        updated = await self.db.cases.find_one({"_id": ObjectId(case_id)})
        return await _enrich_case(self.db, updated)

    async def submit_case(self, case_id: str) -> dict:
        """Investigator submits case for forensic officer review."""
        try:
            doc = await self.db.cases.find_one({"_id": ObjectId(case_id)})
        except Exception:
            raise NotFoundException("Case", case_id)
        if not doc:
            raise NotFoundException("Case", case_id)

        await self.db.cases.update_one(
            {"_id": ObjectId(case_id)},
            {"$set": {
                "status": "under_review",
                "submitted_at": datetime.utcnow(),
                "updated_at": datetime.utcnow(),
            }}
        )
        updated = await self.db.cases.find_one({"_id": ObjectId(case_id)})
        return await _enrich_case(self.db, updated)

    async def approve_case(self, case_id: str, officer_id: str) -> dict:
        """Forensic officer approves the case → sets status to active."""
        try:
            doc = await self.db.cases.find_one({"_id": ObjectId(case_id)})
        except Exception:
            raise NotFoundException("Case", case_id)
        if not doc:
            raise NotFoundException("Case", case_id)

        now = datetime.utcnow()
        await self.db.cases.update_one(
            {"_id": ObjectId(case_id)},
            {"$set": {
                "status": "active",
                "approved_by": officer_id,
                "approved_at": now,
                "rejected_by": None,
                "rejected_at": None,
                "rejection_reason": None,
                "updated_at": now,
            }}
        )
        updated = await self.db.cases.find_one({"_id": ObjectId(case_id)})
        return await _enrich_case(self.db, updated)

    async def reject_case(self, case_id: str, officer_id: str, reason: str) -> dict:
        """Forensic officer rejects the case with a reason."""
        try:
            doc = await self.db.cases.find_one({"_id": ObjectId(case_id)})
        except Exception:
            raise NotFoundException("Case", case_id)
        if not doc:
            raise NotFoundException("Case", case_id)

        now = datetime.utcnow()
        await self.db.cases.update_one(
            {"_id": ObjectId(case_id)},
            {"$set": {
                "status": "rejected",
                "rejected_by": officer_id,
                "rejected_at": now,
                "rejection_reason": reason,
                "updated_at": now,
            }}
        )
        updated = await self.db.cases.find_one({"_id": ObjectId(case_id)})
        return await _enrich_case(self.db, updated)

    async def delete_case(self, case_id: str) -> bool:
        try:
            result = await self.db.cases.delete_one({"_id": ObjectId(case_id)})
        except Exception:
            raise NotFoundException("Case", case_id)
        return result.deleted_count > 0

    async def list_cases(
        self,
        page: int = 1,
        page_size: int = 20,
        search: Optional[str] = None,
        status: Optional[str] = None,
        priority: Optional[str] = None,
        assigned_to: Optional[str] = None,
        created_by: Optional[str] = None,
    ) -> dict:
        query = {}
        if search:
            query["$or"] = [
                {"title": {"$regex": search, "$options": "i"}},
                {"case_number": {"$regex": search, "$options": "i"}},
                {"description": {"$regex": search, "$options": "i"}}
            ]
        if status:
            query["status"] = status
        if priority:
            query["priority"] = priority
        if assigned_to:
            query["assigned_investigator_id"] = assigned_to
        if created_by:
            query["created_by"] = created_by

        skip = (page - 1) * page_size
        total = await self.db.cases.count_documents(query)
        cursor = self.db.cases.find(query).sort("created_at", -1).skip(skip).limit(page_size)

        cases = []
        async for doc in cursor:
            cases.append(await _enrich_case(self.db, doc))

        return {
            "cases": cases,
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size
        }

    async def get_dashboard_stats(self, user_id: Optional[str] = None, role: Optional[str] = None) -> dict:
        # Base query — investigators see only their own cases
        base_query: dict = {}
        if role == "investigator":
            base_query = {"created_by": user_id}

        total = await self.db.cases.count_documents(base_query)
        pending = await self.db.cases.count_documents({**base_query, "status": "pending"})
        under_review = await self.db.cases.count_documents({**base_query, "status": "under_review"})
        active_count = await self.db.cases.count_documents({**base_query, "status": "active"})
        closed_count = await self.db.cases.count_documents({**base_query, "status": "closed"})
        rejected_count = await self.db.cases.count_documents({**base_query, "status": "rejected"})
        high_risk = await self.db.cases.count_documents({**base_query, "priority": {"$in": ["high", "critical"]}})
        evidence_total = await self.db.evidence.count_documents({})
        anomaly_count = await self.db.anomalies.count_documents({"is_resolved": False})

        # Cases awaiting forensic officer approval
        pending_approval = await self.db.cases.count_documents({"status": "under_review"})

        # Monthly cases
        pipeline = [
            {"$match": base_query},
            {"$group": {
                "_id": {"year": {"$year": "$created_at"}, "month": {"$month": "$created_at"}},
                "count": {"$sum": 1}
            }},
            {"$sort": {"_id.year": 1, "_id.month": 1}},
            {"$limit": 12}
        ]
        monthly_cases = []
        async for doc in self.db.cases.aggregate(pipeline):
            monthly_cases.append({
                "year": doc["_id"]["year"],
                "month": doc["_id"]["month"],
                "count": doc["count"]
            })

        # Priority distribution
        priority_pipeline = [
            {"$match": base_query},
            {"$group": {"_id": "$priority", "count": {"$sum": 1}}}
        ]
        priority_dist = {}
        async for doc in self.db.cases.aggregate(priority_pipeline):
            priority_dist[doc["_id"]] = doc["count"]

        # Recent cases
        recent_cursor = self.db.cases.find(base_query).sort("created_at", -1).limit(5)
        recent_cases = []
        async for doc in recent_cursor:
            recent_cases.append(await _enrich_case(self.db, doc))

        # Cases pending officer review (for forensic officer dashboard)
        pending_review_cases = []
        if role in ("forensic_officer", "administrator"):
            review_cursor = self.db.cases.find({"status": "under_review"}).sort("submitted_at", -1).limit(10)
            async for doc in review_cursor:
                pending_review_cases.append(await _enrich_case(self.db, doc))

        return {
            "total_cases": total,
            "pending_cases": pending,
            "under_review_cases": under_review,
            "active_cases": active_count,
            "closed_cases": closed_count,
            "rejected_cases": rejected_count,
            "high_risk_cases": high_risk,
            "total_evidence": evidence_total,
            "unresolved_anomalies": anomaly_count,
            "pending_approval_count": pending_approval,
            "monthly_cases": monthly_cases,
            "priority_distribution": priority_dist,
            "recent_cases": recent_cases,
            "pending_review_cases": pending_review_cases,
        }
