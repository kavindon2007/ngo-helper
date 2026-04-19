from fastapi import APIRouter, Depends, HTTPException
from services.gemini import analyze_causal_report
from services.firebase_service import FirestoreService
from utils.auth import get_current_user, require_role

router = APIRouter()
zones_service = FirestoreService("zones")

@router.post("/analyze-report")
async def analyze_report_causal(data: dict, user: dict = Depends(get_current_user)):
    """
    Advanced Causal Inference endpoint evaluating a disaster report object.
    Requires a 'zone_id' and 'report_text' or similar payload inside the data.
    """
    zone_id = data.get("zone_id")
    if not zone_id:
        raise HTTPException(status_code=400, detail="zone_id is required in the report object.")

    # 1. Look up the specific zone
    zone = zones_service.get(zone_id)
    if not zone:
        raise HTTPException(status_code=404, detail=f"Zone {zone_id} not found.")

    # 2. Extract Data to form causal context
    context = {
        "zone": zone,
        "report_payload": data
    }

    # 3. Fire Gemini Flash Causal Extraction
    analysis = await analyze_causal_report(context)

    # 4. Determine if Priority Score warrants a severity bump
    priority_score = analysis.get("priority_score", 0.0)
    current_severity = zone.get("severity", "stable")
    new_severity = current_severity

    if priority_score >= 0.85:
        new_severity = "critical"
    elif priority_score >= 0.70 and current_severity in ["stable", "low", "medium"]:
        new_severity = "high"
    elif priority_score >= 0.50 and current_severity in ["stable", "low"]:
        new_severity = "medium"

    # 5. Patch the Zone
    zones_service.update(zone_id, {
        "severity": new_severity,
        "causal_priority_score": priority_score,
        "causal_recommendation": analysis.get("recommendation"),
        "causal_reasoning_trace": analysis.get("reasoning_trace")
    })

    return {
        "message": "Causal analysis complete. Zone updated.",
        "results": analysis
    }
