from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from app.models.evidence import EvidenceType, EvidenceStatus


class EvidenceMetadataUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    tags: Optional[List[str]] = None
    evidence_type: Optional[EvidenceType] = None


class EvidenceResponse(BaseModel):
    id: str
    case_id: str
    title: str
    description: Optional[str] = None
    evidence_type: EvidenceType
    file_name: str
    file_size: int
    mime_type: str
    status: EvidenceStatus
    uploaded_by: str
    uploader_name: Optional[str] = None
    tags: List[str] = []
    metadata: Dict[str, Any] = {}
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True


class EvidenceListResponse(BaseModel):
    evidence: List[EvidenceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
