from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class ZoneBase(BaseModel):
    name: str
    district: str
    severity: str = Field(..., pattern="^(critical|high|medium|low|stable)$")
    lat: float
    lng: float
    description: Optional[str] = None
    population: Optional[int] = None
    affected_families: Optional[int] = None
    volunteer_count: int = 0
    resources: int = 50
    water: int = 50
    food: int = 50
    medical: int = 50
    shelter: int = 50
    ngo: Optional[str] = None
    causal_priority_score: Optional[float] = None
    causal_recommendation: Optional[str] = None
    causal_reasoning_trace: Optional[str] = None


class ZoneCreate(ZoneBase):
    pass


class ZoneUpdate(BaseModel):
    name: Optional[str] = None
    district: Optional[str] = None
    severity: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    description: Optional[str] = None
    population: Optional[int] = None
    affected_families: Optional[int] = None
    volunteer_count: Optional[int] = None
    resources: Optional[int] = None
    water: Optional[int] = None
    food: Optional[int] = None
    medical: Optional[int] = None
    shelter: Optional[int] = None
    causal_priority_score: Optional[float] = None
    causal_recommendation: Optional[str] = None
    causal_reasoning_trace: Optional[str] = None


class ZoneResponse(ZoneBase):
    id: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True
