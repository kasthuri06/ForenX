from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from app.models.autopsy import AutopsyStatus, AutopsyAnalysis


class AutopsyReportResponse(BaseModel):
    id: str
    case_id: str
    evidence_id: Optional[str] = None
    file_name: str
    ocr_applied: bool = False
    status: AutopsyStatus
    analysis: Optional[AutopsyAnalysis] = None
    processing_time_seconds: Optional[float] = None
    uploaded_by: str
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True
        extra = "ignore"  # ignore unexpected fields from MongoDB


class AutopsyListResponse(BaseModel):
    reports: List[AutopsyReportResponse]
    total: int


class TimeOfDeathRequest(BaseModel):
    case_id: str
    body_temperature_celsius: Optional[float] = Field(None, ge=-10, le=50)
    ambient_temperature_celsius: Optional[float] = Field(None, ge=-50, le=60)
    humidity_percent: Optional[float] = Field(None, ge=0, le=100)
    livor_mortis_stage: Optional[str] = None
    rigor_mortis_stage: Optional[str] = None
    environment_type: Optional[str] = None
    body_weight_kg: Optional[float] = Field(None, ge=1, le=500)
    clothing_description: Optional[str] = None
    additional_notes: Optional[str] = None


class TimeOfDeathResponse(BaseModel):
    pmi_min_hours: float
    pmi_max_hours: float
    pmi_most_likely_hours: float
    confidence: float
    risk_level: str
    medical_explanation: str
    contributing_factors: List[Dict[str, Any]]
    timeline: List[Dict[str, str]]
    disclaimer: str
