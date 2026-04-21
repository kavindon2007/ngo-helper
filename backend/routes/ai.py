from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from services.gemini import chat_with_gemini, get_zone_recommendations
from services.crisis_memory import search_memories, store_memory
from utils.auth import get_current_user
from typing import Optional, List, Dict, Any
from agents.orchestrator import run_orchestration_pipeline

router = APIRouter()


class ChatRequest(BaseModel):
    message: str
    context: Optional[dict] = None


class MemorySearchRequest(BaseModel):
    query: str
    top_k: int = 5


class MemoryStoreRequest(BaseModel):
    title: str
    content: str
    tags: list[str] = []
    zone: Optional[str] = None
    date: Optional[str] = None
    disaster: Optional[str] = None
    ngo: Optional[str] = None


@router.post("/chat")
async def ai_chat(request: ChatRequest, user: dict = Depends(get_current_user)):
    """Chat with Gemini AI assistant."""
    try:
        # Search for relevant memories for RAG
        retrieved_memories = await search_memories(request.message, top_k=3)
        
        response = await chat_with_gemini(
            message=request.message, 
            context=request.context or {},
            retrieved_memories=retrieved_memories
        )
        return {"response": response, "model": "gemini-2.5-flash"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/recommendations/{zone_id}")
async def get_recommendations(zone_id: str, user: dict = Depends(get_current_user)):
    """Get AI recommendations for a specific zone."""
    try:
        # In production, fetch real zone data from Firestore
        mock_zone = {
            "id": zone_id,
            "name": f"Zone {zone_id}",
            "severity": "high",
            "volunteer_count": 20,
            "water": 40,
            "food": 50,
            "medical": 35,
            "population": 5000,
        }
        recommendations = await get_zone_recommendations(mock_zone)
        return {"zone_id": zone_id, "recommendations": recommendations}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/memory/search")
async def search_crisis_memory(request: MemorySearchRequest, user: dict = Depends(get_current_user)):
    """Semantic search over crisis memory store."""
    try:
        results = await search_memories(request.query, request.top_k)
        return {"query": request.query, "results": results, "count": len(results)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/memory/store")
async def store_crisis_memory(request: MemoryStoreRequest, user: dict = Depends(get_current_user)):
    """Store a new crisis memory with embedding."""
    try:
        data = request.model_dump()
        data["stored_by"] = user.get("email") or user.get("uid")
        memory_id = await store_memory(data)
        return {"id": memory_id, "message": "Memory stored successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/summary/{zone_id}")
async def generate_zone_summary(zone_id: str, user: dict = Depends(get_current_user)):
    """Generate an AI-powered situation summary for a zone."""
    try:
        prompt = f"Generate a concise operational situation report for disaster zone {zone_id}. Include key risks, current resource status, and priority actions. Keep it under 150 words."
        summary = await chat_with_gemini(prompt, {"zoneId": zone_id})
        return {"zone_id": zone_id, "summary": summary}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


class OrchestrateRequest(BaseModel):
    raw_reports: List[str]
    available_volunteers: List[Dict[str, Any]]


@router.post("/orchestrate")
async def ai_orchestrate(request: OrchestrateRequest, user: dict = Depends(get_current_user)):
    """Run the complete ADK multi-agent orchestration pipeline."""
    try:
        action_plan = await run_orchestration_pipeline(
            request.raw_reports, 
            request.available_volunteers
        )
        return action_plan
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
