from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class ReportBase(BaseModel):
    name: str
    zone: Optional[str] = None
    uploaded_by: Optional[str] = None
    url: Optional[str] = None
    size: Optional[str] = None
    status: str = "uploaded"  # uploaded | processing | analysed | failed
    type: str = "document" # document | voice
    ai_summary: Optional[str] = None
    ai_urgency: Optional[str] = None
    ai_needs: Optional[List[str]] = None
    ai_recommendations: Optional[List[str]] = None
    language_detected: Optional[str] = None
    need: Optional[str] = None
    location: Optional[str] = None
    population: Optional[int] = None


class ReportCreate(ReportBase):
    pass


class ReportUpdate(BaseModel):
    zone: Optional[str] = None
    status: Optional[str] = None
    ai_summary: Optional[str] = None
    ai_urgency: Optional[str] = None
    ai_needs: Optional[List[str]] = None
    ai_recommendations: Optional[List[str]] = None
    language_detected: Optional[str] = None
    need: Optional[str] = None
    location: Optional[str] = None
    population: Optional[int] = None


class ReportResponse(ReportBase):
    id: str
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class CrisisMemoryBase(BaseModel):
    title: str
    content: str
    tags: List[str] = []
    zone: Optional[str] = None
    date: Optional[str] = None
    disaster: Optional[str] = None
    ngo: Optional[str] = None
    what_worked: Optional[List[str]] = None
    resource_gaps: Optional[List[str]] = None
    lessons_learned: Optional[List[str]] = None


class CrisisMemoryCreate(CrisisMemoryBase):
    pass


class CrisisMemoryResponse(CrisisMemoryBase):
    id: str
    relevance_score: Optional[float] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True
