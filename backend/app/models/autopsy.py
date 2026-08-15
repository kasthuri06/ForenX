from datetime import datetime
from typing import Optional, List, Dict, Any, Union
from pydantic import BaseModel, Field
from enum import Enum


class AutopsyStatus(str, Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class ToxicologyFinding(BaseModel):
    substance: str
    concentration: Optional[str] = None
    significance: Optional[str] = None


class InjuryPattern(BaseModel):
    location: str
    type: str
    description: str
    significance: Optional[str] = None


class OrganObservation(BaseModel):
    organ: str
    finding: str
    abnormal: bool = False


class PMIEstimate(BaseModel):
    min_hours: Optional[float] = None
    max_hours: Optional[float] = None
    most_likely_hours: Optional[float] = None
    confidence: float = 0.0
    method: str = ""
    explanation: str = ""


class AutopsyAnalysis(BaseModel):
    victim_name: Optional[str] = None
    victim_age: Optional[Union[str, int]] = None
    victim_gender: Optional[str] = None
    autopsy_date: Optional[str] = None
    pathologist: Optional[str] = None
    case_reference: Optional[str] = None
    cause_of_death: Optional[str] = None
    manner_of_death: Optional[str] = None
    mechanism_of_death: Optional[str] = None
    injury_patterns: List[InjuryPattern] = []
    organ_observations: List[OrganObservation] = []
    toxicology_findings: List[ToxicologyFinding] = []
    pmi_estimate: Optional[PMIEstimate] = None
    medical_findings: List[str] = []
    recommendations: List[str] = []
    summary: Optional[str] = None
    confidence_score: float = 0.0
    extracted_entities: Dict[str, List[str]] = {}
    reasoning: Dict[str, str] = {}

    class Config:
        extra = "ignore"


class AutopsyReportDB(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")
    case_id: str
    evidence_id: Optional[str] = None
    file_name: str
    file_path: str
    original_text: Optional[str] = None
    ocr_applied: bool = False
    status: AutopsyStatus = AutopsyStatus.PENDING
    analysis: Optional[AutopsyAnalysis] = None
    processing_time_seconds: Optional[float] = None
    uploaded_by: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
