from fastapi import APIRouter, Depends, HTTPException
from models.zone import ZoneCreate, ZoneUpdate, ZoneResponse
from services.firebase_service import FirestoreService
from services.gemini import generate_after_action_report
from services.crisis_memory import store_memory
from utils.auth import get_current_user, require_role
from typing import List
from datetime import datetime

router = APIRouter()
zones_service = FirestoreService("zones")

MOCK_ZONES = [
    {"id": "z1", "name": "Wayanad North", "district": "Wayanad", "severity": "critical", "lat": 11.6, "lng": 76.08, "volunteer_count": 42, "resources": 32, "population": 12000, "affected_families": 2800, "water": 25, "food": 40, "medical": 20, "shelter": 60, "ngo": "Red Cross India"},
    {"id": "z2", "name": "Kozhikode Coast", "district": "Kozhikode", "severity": "high", "lat": 11.25, "lng": 75.77, "volunteer_count": 28, "resources": 55, "population": 8500, "affected_families": 1200, "water": 65, "food": 50, "medical": 45, "shelter": 70, "ngo": "Kerala Rescue"},
    {"id": "z3", "name": "Malappuram Central", "district": "Malappuram", "severity": "medium", "lat": 11.07, "lng": 76.07, "volunteer_count": 15, "resources": 70, "population": 5200, "affected_families": 680, "water": 75, "food": 70, "medical": 65, "shelter": 80, "ngo": "Aid India"},
    {"id": "z4", "name": "Thrissur Relief Camp", "district": "Thrissur", "severity": "stable", "lat": 10.52, "lng": 76.21, "volunteer_count": 60, "resources": 88, "population": 3800, "affected_families": 520, "water": 90, "food": 85, "medical": 90, "shelter": 95, "ngo": "UNDP Kerala"},
    {"id": "z5", "name": "Idukki Highland", "district": "Idukki", "severity": "low", "lat": 9.9, "lng": 77.1, "volunteer_count": 11, "resources": 62, "population": 2100, "affected_families": 290, "water": 70, "food": 65, "medical": 60, "shelter": 72, "ngo": "Caritas Kerala"},
]


@router.get("/", response_model=List[dict])
async def get_zones(user: dict = Depends(get_current_user)):
    try:
        zones = zones_service.get_all(order_by="created_at")
        return zones if zones else MOCK_ZONES
    except Exception:
        return MOCK_ZONES


@router.get("/{zone_id}")
async def get_zone(zone_id: str, user: dict = Depends(get_current_user)):
    try:
        zone = zones_service.get(zone_id)
        if zone:
            return zone
    except Exception:
        pass
    mock = next((z for z in MOCK_ZONES if z["id"] == zone_id), None)
    if not mock:
        raise HTTPException(status_code=404, detail="Zone not found")
    return mock


@router.post("/", status_code=201)
async def create_zone(data: ZoneCreate, user: dict = Depends(require_role(["NGO Admin", "Coordinator"]))):
    try:
        doc_id = zones_service.create(data.model_dump())
        return {"id": doc_id, "message": "Zone created"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{zone_id}")
async def update_zone(zone_id: str, data: ZoneUpdate, user: dict = Depends(require_role(["NGO Admin", "Coordinator"]))):
    try:
        zones_service.update(zone_id, data.model_dump(exclude_none=True))
        return {"message": "Zone updated"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{zone_id}")
async def delete_zone(zone_id: str, user: dict = Depends(require_role(["NGO Admin", "Coordinator"]))):
    try:
        zones_service.delete(zone_id)
        return {"message": "Zone deleted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{zone_id}/close")
async def close_crisis(zone_id: str, user: dict = Depends(require_role(["NGO Admin", "Coordinator"]))):
    """Closes a zone, generates an AAR via Gemini, and stores it as a vectorized memory."""
    try:
        # 1. Fetch zone details realistically pulling history if needed
        zone = zones_service.get(zone_id)
        if not zone:
            # Fallback to mock for testing
            zone = next((z for z in MOCK_ZONES if z["id"] == zone_id), {"name": "Unknown Zone", "severity": "stable"})
            
        context_data = {
            "zone_name": zone.get("name"),
            "district": zone.get("district"),
            "severity_history": zone.get("severity"),
            "final_population": zone.get("population"),
            "volunteers_used": zone.get("volunteer_count")
        }

        # 2. Extract AAR insights via Gemini 2.0
        aar_report = await generate_after_action_report(context_data)
        
        # 3. Formulate the Crisis Memory document
        memory_payload = {
            "title": f"{zone.get('name')} Operation Review",
            "content": f"Crisis closed on {datetime.utcnow().strftime('%Y-%m-%d')}.",
            "tags": [zone.get("severity", "stable"), zone.get("district", "unknown")],
            "zone": zone.get("name"),
            "date": datetime.utcnow().strftime('%Y-%m-%d'),
            "disaster": f"{zone.get('district')} Emergency",
            "what_worked": aar_report.get("what_worked", []),
            "resource_gaps": aar_report.get("resource_gaps", []),
            "lessons_learned": aar_report.get("lessons_learned", [])
        }
        
        # 4. Store memory which handles Text-Embedding-004 automatically 
        memory_id = await store_memory(memory_payload)
        
        # 5. Update actual Zone to closed
        zones_service.update(zone_id, {"severity": "stable", "status": "closed"})
        
        return {
            "message": "Crisis successfully closed and vectorized.",
            "memory_id": memory_id,
            "aar": aar_report
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
