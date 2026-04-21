from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.firebase_service import get_db, FirestoreService
from services.gemini import chat_with_gemini
from agents.orchestrator import run_orchestration_pipeline
import json
import logging
from datetime import datetime, timedelta

router = APIRouter()
logger = logging.getLogger(__name__)

class SimulateRequest(BaseModel):
    scenario: str

@router.post("/reset")
async def reset_demo():
    """Resets the demo data to its seed state."""
    try:
        db = get_db()
        # Delete all docs in zones, volunteers, reports, alerts
        for col in ["zones", "volunteers", "reports", "alerts"]:
            docs = db.collection(col).stream()
            for doc in docs:
                db.collection(col).document(doc.id).delete()
                
        # Re-run seed script
        import sys, os
        backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        if backend_dir not in sys.path:
            sys.path.insert(0, backend_dir)
        from scripts.seed_firestore import seed_database
        
        seed_database()
        
        # Count original seeded (rough estimate or just fixed string)
        return {"status": "reset", "message": "Demo data successfully reset."}
    except Exception as e:
        logger.error(f"Error resetting demo: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/simulate-crisis")
async def simulate_crisis(request: SimulateRequest):
    """Simulates a crisis, generates synthetic reports, and triggers AI orchestration."""
    try:
        scenario = request.scenario
        prompt = f"""Generate 5 realistic disaster reports for a '{scenario}' scenario.
Return ONLY valid JSON in this exact structure:
[
  {{
    "name": "Report Name.txt",
    "uploaded_by": "volunteer@ngo.org",
    "zone": "Velachery Main",
    "extracted_text": "Detailed raw text about the situation...",
    "type": "document"
  }}
]
Make them sound extremely urgent. Do not include markdown formatting or backticks around the structure, ONLY literal JSON. Ensure zone names match exactly one of these: 'Velachery Main', 'Pallikaranai Marshes', 'Saidapet Riverbank', 'Tambaram West'.
"""
        response_text = await chat_with_gemini(prompt)
        
        if response_text.startswith("```json"):
            response_text = response_text.split("```json")[-1].split("```")[0].strip()
        elif response_text.startswith("```"):
            response_text = response_text.split("```")[-1].split("```")[0].strip()
            
        reports_data = json.loads(response_text)
        
        reports_service = FirestoreService("reports")
        zones_service = FirestoreService("zones")
        
        now = datetime.utcnow()
        created_reports = []
        for i, report in enumerate(reports_data):
            # Seed them with artificially old timestamps to show up in Unserved Needs
            # Range: 1 hour to 10 hours ago
            report["created_at"] = (now - timedelta(hours=2 + i)).isoformat()
            report["status"] = "uploaded"
            doc_id = reports_service.create(report)
            report["id"] = doc_id
            created_reports.append(report)
            
        zones = zones_service.get_all()
        zone_names_affected = list(set([r.get("zone", "") for r in created_reports]))
        
        # For the unserved needs map to be populated, make sure the affected zones have 0 volunteers
        for z in zones:
            if z.get("name") in zone_names_affected:
                zones_service.update(z["id"], {"volunteer_count": 0})
                
        # Trigger ADK orchestrator
        raw_report_texts = [json.dumps(r) for r in created_reports]
        
        vol_service = FirestoreService("volunteers")
        volunteers = vol_service.get_all()
        
        action_plan = await run_orchestration_pipeline(
            raw_reports=raw_report_texts,
            available_volunteers=volunteers
        )
        
        return action_plan
        
    except Exception as e:
        logger.error(f"Error simulating crisis: {e}")
        raise HTTPException(status_code=500, detail=str(e))
