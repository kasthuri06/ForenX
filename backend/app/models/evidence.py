from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from enum import Enum


class EvidenceType(str, Enum):
    PDF = "pdf"
    IMAGE = "image"
    TEXT = "text"
    CSV = "csv"
    CCTV = "cctv"
    GPS_LOG = "gps_log"
    CALL_LOG = "call_log"
    MOBILE_METADATA = "mobile_metadata"
    LOCATION_HISTORY = "location_history"
    OTHER = "other"


class EvidenceStatus(str, Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    ANALYZED = "analyzed"
    FAILED = "failed"


class EvidenceDB(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")
    case_id: str
    title: str
    description: Optional[str] = None
    evidence_type: EvidenceType
    file_name: str
    file_path: str
    file_size: int
    mime_type: str
    status: EvidenceStatus = EvidenceStatus.PENDING
    uploaded_by: str
    extracted_text: Optional[str] = None
    metadata: Dict[str, Any] = {}
    tags: List[str] = []
    chain_of_custody: List[Dict[str, Any]] = []
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
