from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from enum import Enum


class MessageRole(str, Enum):
    USER = "user"
    ASSISTANT = "assistant"
    SYSTEM = "system"


class ChatMessage(BaseModel):
    role: MessageRole
    content: str
    sources: List[Dict[str, Any]] = []
    confidence: Optional[float] = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class ChatHistoryDB(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")
    case_id: str
    user_id: str
    session_id: str
    messages: List[ChatMessage] = []
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
