from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, EmailStr
from bson import ObjectId
from enum import Enum


class UserRole(str, Enum):
    ADMINISTRATOR = "administrator"
    INVESTIGATOR = "investigator"
    FORENSIC_OFFICER = "forensic_officer"
    FORENSIC_EXPERT = "forensic_expert"
    READONLY_REVIEWER = "readonly_reviewer"


class PyObjectId(ObjectId):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid ObjectId")
        return ObjectId(v)

    @classmethod
    def __get_pydantic_core_schema__(cls, source_type, handler):
        from pydantic_core import core_schema
        return core_schema.no_info_plain_validator_function(cls.validate)


class UserDB(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")
    username: str
    email: str
    full_name: str
    hashed_password: str
    role: UserRole = UserRole.READONLY_REVIEWER
    is_active: bool = True
    department: Optional[str] = None
    badge_number: Optional[str] = None
    profile_image: Optional[str] = None
    last_login: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
