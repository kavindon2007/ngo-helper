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

@router.get("/", response_model=List[dict])
async def get_zones(user: dict = Depends(get_current_user)):
    try:
        return zones_service.get_all(order_by="created_at")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{zone_id}")
async def get_zone(zone_id: str, user: dict = Depends(get_current_user)):
    try:
        zone = zones_service.get(zone_id)
        if zone:
            return zone
        raise HTTPException(status_code=404, detail="Zone not found")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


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
        # 1. Fetch zone details
        zone = zones_service.get(zone_id)
        if not zone:
            raise HTTPException(status_code=404, detail="Zone not found")
            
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
