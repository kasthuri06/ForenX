from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field
from enum import Enum


class CasePriority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class CaseStatus(str, Enum):
    DRAFT = "draft"
    PENDING = "pending"
    UNDER_REVIEW = "under_review"
    APPROVED = "approved"
    ACTIVE = "active"
    REJECTED = "rejected"
    CLOSED = "closed"
    ARCHIVED = "archived"
    # Legacy values from old data
    OPEN = "open"
    PENDING_REVIEW = "pending_review"


class VictimInfo(BaseModel):
    full_name: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    nationality: Optional[str] = None
    id_number: Optional[str] = None
    physical_description: Optional[str] = None
    known_conditions: Optional[str] = None


class IncidentLocation(BaseModel):
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    coordinates: Optional[dict] = None
    scene_description: Optional[str] = None


class CaseDB(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")
    case_number: str
    title: str
    description: str
    status: CaseStatus = CaseStatus.PENDING
    priority: CasePriority = CasePriority.MEDIUM
    victim_info: Optional[VictimInfo] = None
    incident_location: Optional[IncidentLocation] = None
    incident_date: Optional[datetime] = None
    assigned_investigator_id: Optional[str] = None
    created_by: str
    tags: List[str] = []
    risk_score: Optional[float] = None
    ai_analysis_count: int = 0
    evidence_count: int = 0
    # Approval workflow
    approved_by: Optional[str] = None
    approved_at: Optional[datetime] = None
    rejected_by: Optional[str] = None
    rejected_at: Optional[datetime] = None
    rejection_reason: Optional[str] = None
    submitted_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    closed_at: Optional[datetime] = None

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
