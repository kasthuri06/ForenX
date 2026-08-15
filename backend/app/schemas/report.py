from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime
from app.models.report import ReportStatus


class ReportResponse(BaseModel):
    id: str
    case_id: str
    title: str
    file_name: str
    file_path: str
    file_size: Optional[int] = None
    status: ReportStatus
    generated_by: str
    sections: List[str] = []
    metadata: Dict[str, Any] = {}
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True


class ReportListResponse(BaseModel):
    reports: List[ReportResponse]
    total: int
