from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from enum import Enum


class TimelineEventType(str, Enum):
    AUTOPSY_FINDING = "autopsy_finding"
    DIGITAL_EVIDENCE = "digital_evidence"
    WITNESS_STATEMENT = "witness_statement"
    CCTV_FOOTAGE = "cctv_footage"
    GPS_DATA = "gps_data"
    CALL_LOG = "call_log"
    ANOMALY = "anomaly"
    INVESTIGATION_ACTION = "investigation_action"
    AI_INFERENCE = "ai_inference"


class TimelineEventDB(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")
    case_id: str
    event_type: TimelineEventType
    title: str
    description: str
    event_time: datetime
    source: str
    evidence_ids: List[str] = []
    location: Optional[str] = None
    is_anomaly: bool = False
    confidence: float = 1.0
    metadata: Dict[str, Any] = {}
    created_by: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
