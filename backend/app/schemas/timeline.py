from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from app.models.timeline import TimelineEventType


class CreateTimelineEventRequest(BaseModel):
    event_type: TimelineEventType
    title: str = Field(..., min_length=1, max_length=200)
    description: str
    event_time: datetime
    source: str
    evidence_ids: List[str] = []
    location: Optional[str] = None
    confidence: float = Field(1.0, ge=0.0, le=1.0)
    metadata: Dict[str, Any] = {}


class TimelineEventResponse(BaseModel):
    id: str
    case_id: str
    event_type: TimelineEventType
    title: str
    description: str
    event_time: datetime
    source: str
    evidence_ids: List[str] = []
    location: Optional[str] = None
    is_anomaly: bool
    confidence: float
    metadata: Dict[str, Any] = {}
    created_by: str
    created_at: datetime

    class Config:
        populate_by_name = True


class DigitalCorrelationRequest(BaseModel):
    case_id: str
    cctv_timestamps: List[Dict[str, Any]] = []
    gps_logs: List[Dict[str, Any]] = []
    call_logs: List[Dict[str, Any]] = []
    mobile_metadata: List[Dict[str, Any]] = []
    location_history: List[Dict[str, Any]] = []


class CorrelationResponse(BaseModel):
    unified_timeline: List[Dict[str, Any]]
    missing_intervals: List[Dict[str, Any]]
    suspicious_movements: List[Dict[str, Any]]
    evidence_relationships: List[Dict[str, Any]]
    anomalies_detected: int
    summary: str
