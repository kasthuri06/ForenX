from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from app.models.case import CasePriority, CaseStatus, VictimInfo, IncidentLocation


class CreateCaseRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=10)
    priority: CasePriority = CasePriority.MEDIUM
    victim_info: Optional[VictimInfo] = None
    incident_location: Optional[IncidentLocation] = None
    incident_date: Optional[datetime] = None
    assigned_investigator_id: Optional[str] = None
    tags: List[str] = []


class UpdateCaseRequest(BaseModel):
    title: Optional[str] = Field(None, min_length=3, max_length=200)
    description: Optional[str] = Field(None, min_length=10)
    priority: Optional[CasePriority] = None
    victim_info: Optional[VictimInfo] = None
    incident_location: Optional[IncidentLocation] = None
    incident_date: Optional[datetime] = None
    assigned_investigator_id: Optional[str] = None
    tags: Optional[List[str]] = None


class RejectCaseRequest(BaseModel):
    rejection_reason: str = Field(..., min_length=5, max_length=1000)


class CaseResponse(BaseModel):
    id: str
    case_number: str
    title: str
    description: str
    status: CaseStatus
    priority: CasePriority
    victim_info: Optional[VictimInfo] = None
    incident_location: Optional[IncidentLocation] = None
    incident_date: Optional[datetime] = None
    assigned_investigator_id: Optional[str] = None
    assigned_investigator_name: Optional[str] = None
    created_by: str
    created_by_name: Optional[str] = None
    tags: List[str] = []
    risk_score: Optional[float] = None
    ai_analysis_count: int = 0
    evidence_count: int = 0
    # Approval workflow
    approved_by: Optional[str] = None
    approved_by_name: Optional[str] = None
    approved_at: Optional[datetime] = None
    rejected_by: Optional[str] = None
    rejected_by_name: Optional[str] = None
    rejected_at: Optional[datetime] = None
    rejection_reason: Optional[str] = None
    submitted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True


class CaseListResponse(BaseModel):
    cases: List[CaseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
