from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime


class ChatMessageRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    session_id: Optional[str] = None


class ChatSource(BaseModel):
    document_name: str
    document_type: str
    evidence_id: Optional[str] = None
    relevant_excerpt: str
    relevance_score: float


class ChatMessageResponse(BaseModel):
    session_id: str
    message: str
    response: str
    sources: List[ChatSource] = []
    confidence: float
    timestamp: datetime

    class Config:
        populate_by_name = True


class ChatHistoryResponse(BaseModel):
    session_id: str
    case_id: str
    messages: List[Dict[str, Any]]
    created_at: datetime
    updated_at: datetime
