from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from enum import Enum


class AnomalyType(str, Enum):
    CONFLICTING_TIMESTAMP = "conflicting_timestamp"
    IMPOSSIBLE_MOVEMENT = "impossible_movement"
    MEDICAL_INCONSISTENCY = "medical_inconsistency"
    DUPLICATE_EVIDENCE = "duplicate_evidence"
    SUSPICIOUS_PATTERN = "suspicious_pattern"
    DATA_INTEGRITY = "data_integrity"


class AnomalySeverity(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class AnomalyDB(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")
    case_id: str
    anomaly_type: AnomalyType
    severity: AnomalySeverity
    title: str
    description: str
    explanation: str
    affected_evidence_ids: List[str] = []
    detected_by: str
    is_resolved: bool = False
    resolution_notes: Optional[str] = None
    metadata: Dict[str, Any] = {}
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
