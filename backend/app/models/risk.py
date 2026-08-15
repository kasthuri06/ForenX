from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from enum import Enum


class RiskLevel(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class RiskFactor(BaseModel):
    factor: str
    contribution: float
    explanation: str
    evidence_refs: List[str] = []


class RiskScoreDB(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")
    case_id: str
    overall_score: float
    risk_level: RiskLevel
    factors: List[RiskFactor] = []
    summary: str
    recommendations: List[str] = []
    calculated_by: str
    confidence: float = 0.0
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
