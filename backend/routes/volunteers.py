from fastapi import APIRouter, Depends, HTTPException
from models.volunteer import VolunteerCreate, VolunteerUpdate
from services.firebase_service import FirestoreService
from services.gemini import analyze_dispatch_deduplication
from utils.auth import get_current_user, require_role
from datetime import datetime

router = APIRouter()
volunteers_service = FirestoreService("volunteers")
alerts_service = FirestoreService("alerts")

MOCK_VOLUNTEERS = [
    {"id": "v1", "name": "Dr. Priya Nair", "role": "Medical Officer", "skills": ["Medical", "Counseling"], "zone_name": "Wayanad North", "status": "deployed", "phone": "+91 98765 43210", "experience": 8, "rating": 4.9},
    {"id": "v2", "name": "Arjun Menon", "role": "Logistics Coordinator", "skills": ["Logistics", "Communication"], "zone_name": "Kozhikode Coast", "status": "active", "phone": "+91 87654 32109", "experience": 5, "rating": 4.7},
    {"id": "v3", "name": "Fatima Begum", "role": "Search & Rescue Lead", "skills": ["Search & Rescue", "Engineering"], "zone_name": "Wayanad North", "status": "deployed", "phone": "+91 76543 21098", "experience": 6, "rating": 4.8},
    {"id": "v4", "name": "Ravi Kumar", "role": "Communication Specialist", "skills": ["Communication"], "zone_name": None, "status": "standby", "phone": "+91 65432 10987", "experience": 3, "rating": 4.4},
]


@router.get("/")
async def get_volunteers(zone_id: str = None, user: dict = Depends(get_current_user)):
    try:
        filters = [["zone_id", "==", zone_id]] if zone_id else []
        result = volunteers_service.get_all(filters=filters, order_by="name", desc=False)
        return result if result else MOCK_VOLUNTEERS
    except Exception:
        return MOCK_VOLUNTEERS


@router.get("/{volunteer_id}")
async def get_volunteer(volunteer_id: str, user: dict = Depends(get_current_user)):
    try:
        v = volunteers_service.get(volunteer_id)
        if v:
            return v
    except Exception:
        pass
    mock = next((v for v in MOCK_VOLUNTEERS if v["id"] == volunteer_id), None)
    if not mock:
        raise HTTPException(status_code=404, detail="Volunteer not found")
    return mock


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
                result = await analyze_dispatch_deduplication(current_volunteer, external_deployments)
                
                # 4. If duplicate, trigger real-time alert mapping
                if result.get("classification") == "duplicate":
                    alerts_service.create({
                        "title": "Duplicate Dispatch Warning",
                        "message": f"Another NGO has overlapping {current_volunteer.get('role', 'skills')} in {zone_name}. Coordinate or redirect? Reason: {result.get('reasoning')}",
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
