from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
from datetime import datetime
from app.models.risk import RiskLevel, RiskFactor


class RiskScoreResponse(BaseModel):
    id: Optional[str] = None
    case_id: str
    overall_score: float
    risk_level: RiskLevel
    factors: List[Dict[str, Any]] = []
    summary: str
    recommendations: List[str] = []
    calculated_by: str
    confidence: float
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True
