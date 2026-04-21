from fastapi import APIRouter, Depends, HTTPException
from models.volunteer import VolunteerCreate, VolunteerUpdate
from services.firebase_service import FirestoreService
from services.gemini import analyze_dispatch_deduplication
from services.burnout_service import calculate_burnout_risk
from utils.auth import get_current_user, require_role
from datetime import datetime

router = APIRouter()
volunteers_service = FirestoreService("volunteers")
alerts_service = FirestoreService("alerts")

import logging

logger = logging.getLogger(__name__)
@router.get("/")
async def get_volunteers(zone_id: str = None, user: dict = Depends(get_current_user)):
    try:
        filters = [["zone_id", "==", zone_id]] if zone_id else []
        result = volunteers_service.get_all(filters=filters, order_by="name", desc=False)
        return result if result else []
    except Exception as e:
        logger.error(f"Firestore error: {e}")
        raise HTTPException(status_code=503, detail="Database unavailable. Check Firebase configuration.")


@router.get("/{volunteer_id}")
async def get_volunteer(volunteer_id: str, user: dict = Depends(get_current_user)):
    try:
        v = volunteers_service.get(volunteer_id)
        if v:
            return v
        raise HTTPException(status_code=404, detail="Volunteer not found")
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Firestore error: {e}")
        raise HTTPException(status_code=503, detail="Database unavailable. Check Firebase configuration.")


@router.get("/{volunteer_id}/burnout")
async def get_volunteer_burnout(volunteer_id: str, user: dict = Depends(get_current_user)):
    try:
        return calculate_burnout_risk(volunteer_id)
    except Exception as e:
        logger.error(f"Burnout check error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/", status_code=201)
async def create_volunteer(data: VolunteerCreate, user: dict = Depends(require_role(["NGO Admin", "Coordinator"]))):
    try:
        doc_id = volunteers_service.create(data.model_dump())
        return {"id": doc_id, "message": "Volunteer registered"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{volunteer_id}")
async def update_volunteer(volunteer_id: str, data: VolunteerUpdate, user: dict = Depends(require_role(["NGO Admin", "Coordinator", "Volunteer"]))):
    try:
        volunteers_service.update(volunteer_id, data.model_dump(exclude_none=True))
        return {"message": "Volunteer updated"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{volunteer_id}")
async def delete_volunteer(volunteer_id: str, user: dict = Depends(require_role(["NGO Admin", "Coordinator"]))):
    try:
        volunteers_service.delete(volunteer_id)
        return {"message": "Volunteer removed"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{volunteer_id}/assign")
async def assign_volunteer(volunteer_id: str, body: dict, user: dict = Depends(require_role(["NGO Admin", "Coordinator"]))):
    zone_id = body.get("zone_id")
    zone_name = body.get("zone_name")
    if not zone_id:
        raise HTTPException(status_code=400, detail="zone_id required")
        
    try:
        # Cross-NGO Deduplication Logic
        current_volunteer = volunteers_service.get(volunteer_id)
        if current_volunteer:
            my_ngo = user.get("ngo") or current_volunteer.get("ngo")
            
            # 1. Fetch other active interventions in this zone
            all_in_zone = volunteers_service.get_all(filters=[["zone_id", "==", zone_id], ["status", "==", "deployed"]])
            
            # 2. Filter for external NGOs
            external_deployments = [v for v in all_in_zone if v.get("ngo") != my_ngo]
            
            if external_deployments:
                # 3. Analyze overlap via Causal Deduplication Logic
                active_dispatches = [current_volunteer] + external_deployments
                result = await analyze_dispatch_deduplication(active_dispatches)
                
                # 4. If duplicate, trigger real-time alert mapping
                duplicates = result.get("duplicates", [])
                if current_volunteer.get("id") in duplicates:
                    recommendation = result.get("recommendations", [""])[0] if result.get("recommendations") else "Coordinate or redirect."
                    alerts_service.create({
                        "title": "Duplicate Dispatch Warning",
                        "message": f"Another NGO has overlapping {current_volunteer.get('role', 'skills')} in {zone_name}. {recommendation}",
                        "severity": "high",
                        "type": "Duplicate dispatch alert",
                        "zone_name": zone_name,
                        "zone_id": zone_id,
                        "created_at": datetime.utcnow().isoformat()
                    })

        # Process the assignment successfully regardless of duplication
        volunteers_service.update(volunteer_id, {"zone_id": zone_id, "zone_name": zone_name, "status": "deployed"})
        return {"message": f"Volunteer assigned to zone {zone_name}"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
