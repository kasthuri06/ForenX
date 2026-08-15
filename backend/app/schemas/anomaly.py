from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
from app.models.anomaly import AnomalyType, AnomalySeverity


class AnomalyResponse(BaseModel):
    id: str
    case_id: str
    anomaly_type: AnomalyType
    severity: AnomalySeverity
    title: str
    description: str
    explanation: str
    affected_evidence_ids: List[str] = []
    detected_by: str
    is_resolved: bool
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True


class AnomalyListResponse(BaseModel):
    anomalies: List[AnomalyResponse]
    total: int


class ResolveAnomalyRequest(BaseModel):
    resolution_notes: str = Field(..., min_length=10)
