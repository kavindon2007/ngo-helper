from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime


class VolunteerBase(BaseModel):
    name: str
    role: str
    skills: List[str] = []
    phone: Optional[str] = None
    email: Optional[EmailStr] = None
    zone_id: Optional[str] = None
    zone_name: Optional[str] = None
    status: str = Field("standby", pattern="^(active|deployed|standby|unavailable)$")
    experience: int = 0
    rating: float = 0.0
    ngo: Optional[str] = None


class VolunteerCreate(VolunteerBase):
    pass


class VolunteerUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    skills: Optional[List[str]] = None
    phone: Optional[str] = None
    email: Optional[EmailStr] = None
    zone_id: Optional[str] = None
    zone_name: Optional[str] = None
    status: Optional[str] = None
    experience: Optional[int] = None
    rating: Optional[float] = None


class VolunteerResponse(VolunteerBase):
    id: str
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True
