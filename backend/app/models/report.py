from datetime import datetime
from typing import Optional, Dict, Any, List
from pydantic import BaseModel, Field
from enum import Enum


class ReportStatus(str, Enum):
    GENERATING = "generating"
    COMPLETED = "completed"
    FAILED = "failed"


class ReportDB(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")
    case_id: str
    title: str
    file_name: str
    file_path: str
    file_size: Optional[int] = None
    status: ReportStatus = ReportStatus.GENERATING
    generated_by: str
    sections: List[str] = []
    metadata: Dict[str, Any] = {}
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
