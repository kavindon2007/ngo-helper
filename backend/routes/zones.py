from fastapi import APIRouter, Depends, HTTPException
from models.zone import ZoneCreate, ZoneUpdate, ZoneResponse
from services.firebase_service import FirestoreService
from services.gemini import generate_after_action_report
from services.crisis_memory import store_memory
from services.deduplication_service import detect_duplicate_dispatches
from utils.auth import get_current_user, require_role
from typing import List
from datetime import datetime

router = APIRouter()
zones_service = FirestoreService("zones")
import logging

logger = logging.getLogger(__name__)

@router.get("/", response_model=List[dict])
async def get_zones(user: dict = Depends(get_current_user)):
    try:
        zones = zones_service.get_all()
        return zones if zones else []
    except Exception as e:
        logger.error(f"Firestore error: {e}")
        raise HTTPException(status_code=503, detail="Database unavailable. Check Firebase configuration.")

@router.get("/unserved")
async def get_unserved_zones(user: dict = Depends(get_current_user)):
    """Fetch zones with active reports > 30 mins ago and no volunteers assigned."""
    try:
        zones = zones_service.get_all()
        reports_service = FirestoreService("reports")
        reports = reports_service.get_all()
        
        zone_reports = {}
        for r in reports:
            z_name = r.get("zone")
            if not z_name: continue
            if z_name not in zone_reports:
                zone_reports[z_name] = []
            zone_reports[z_name].append(r)
            
        unserved = []
        now = datetime.utcnow()
        for z in zones:
            z_name = z.get("name")
            z_reports = zone_reports.get(z_name, [])
            dispatches = z.get("volunteer_count", 0)
            
            if len(z_reports) >= 1 and dispatches == 0:
                oldest_report_time = None
                for r in z_reports:
                    if "created_at" in r:
                        try:
                            created_at = r.get("created_at")
                            if isinstance(created_at, str):
                                r_time = datetime.fromisoformat(created_at.replace('Z', '+00:00'))
                                if r_time.tzinfo:
                                    r_time = r_time.replace(tzinfo=None)
                            else:
                                r_time = created_at.replace(tzinfo=None)
                                
                            if not oldest_report_time or r_time < oldest_report_time:
                                oldest_report_time = r_time
                        except Exception:
                            pass
                
                if oldest_report_time:
                    wait_time_hours = (now - oldest_report_time).total_seconds() / 3600
                    if wait_time_hours > 0.5:
                        z["waiting_hours"] = round(wait_time_hours, 2)
                        unserved.append(z)
                        
        unserved.sort(key=lambda x: x["waiting_hours"], reverse=True)
        return unserved
    except Exception as e:
        logger.error(f"Error fetching unserved zones: {e}")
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
        logger.error(f"Firestore error: {e}")
        raise HTTPException(status_code=503, detail="Database unavailable. Check Firebase configuration.")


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

@router.get("/{zone_id}/deduplication-check")
async def deduplication_check(zone_id: str, user: dict = Depends(get_current_user)):
    """Checks for duplicate dispatches by multiple NGOs in the same area."""
    try:
        result = await detect_duplicate_dispatches(zone_id)
        return result
    except Exception as e:
        logger.error(f"Deduplication check error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{zone_id}/close")
async def close_crisis(zone_id: str, user: dict = Depends(require_role(["NGO Admin", "Coordinator"]))):
    """Closes a zone, generates an AAR via Gemini, and stores it as a vectorized memory."""
    try:
        # 1. Fetch zone details realistically pulling history if needed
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

        # 2. Extract AAR insights via Gemini 2.5
        aar_report_text = await generate_after_action_report(
            zone_id=zone_id,
            crisis_type=f"{zone.get('district')} Emergency",
            start_time="",
            end_time=datetime.utcnow().strftime('%Y-%m-%d'),
            volunteers_deployed=zone.get("volunteer_count", 0),
            resources_used={"population": zone.get("population", 0)}
        )
        
        # 3. Formulate the Crisis Memory document
        memory_payload = {
            "title": f"{zone.get('name')} Operation Review",
            "content": f"Crisis closed on {datetime.utcnow().strftime('%Y-%m-%d')}.\n\n{aar_report_text}",
            "tags": [zone.get("severity", "stable"), zone.get("district", "unknown")],
            "zone": zone.get("name"),
            "date": datetime.utcnow().strftime('%Y-%m-%d'),
            "disaster": f"{zone.get('district')} Emergency"
        }
        
        # 4. Store memory which handles Text-Embedding-004 automatically 
        memory_id = await store_memory(memory_payload)
        
        # 5. Update actual Zone to closed
        zones_service.update(zone_id, {"severity": "stable", "status": "closed"})
        
        return {
            "message": "Crisis successfully closed and vectorized.",
            "memory_id": memory_id,
            "aar": aar_report_text
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
