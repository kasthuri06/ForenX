from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime
from app.models.user import UserRole


class UserAdminResponse(BaseModel):
    id: str
    username: str
    email: str
    full_name: str
    role: UserRole
    department: Optional[str] = None
    badge_number: Optional[str] = None
    is_active: bool
    last_login: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True


class UpdateUserRequest(BaseModel):
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None
    full_name: Optional[str] = None
    department: Optional[str] = None
    badge_number: Optional[str] = None
    password: Optional[str] = Field(None, min_length=8)


class AdminStatsResponse(BaseModel):
    total_users: int
    active_users: int
    total_cases: int
    total_evidence: int
    total_ai_analyses: int
    total_reports: int
    total_anomalies: int
    users_by_role: Dict[str, int]


class AuditLogResponse(BaseModel):
    id: str
    user_id: str
    username: str
    action: str
    resource_type: str
    resource_id: Optional[str] = None
    details: Optional[str] = None
    ip_address: Optional[str] = None
    status: str
    metadata: Dict[str, Any] = {}
    created_at: datetime


class AuditLogListResponse(BaseModel):
    logs: List[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
