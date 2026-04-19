from fastapi import APIRouter, Depends, HTTPException
from services.firebase_service import FirestoreService
from services.gemini import analyze_report, analyze_audio_report
from utils.auth import get_current_user, require_role

router = APIRouter()
reports_service = FirestoreService("reports")


@router.get("/")
async def get_reports(user: dict = Depends(get_current_user)):
    try:
        return reports_service.get_all(order_by="created_at")
    except Exception:
        return []


@router.get("/{report_id}")
async def get_report(report_id: str, user: dict = Depends(get_current_user)):
    try:
        report = reports_service.get(report_id)
        if not report:
            raise HTTPException(status_code=404, detail="Report not found")
        return report
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/")
async def create_report(data: dict, user: dict = Depends(require_role(["NGO Admin", "Coordinator", "Volunteer"]))):
    try:
        data["uploaded_by"] = user.get("email") or user.get("uid")
        doc_id = reports_service.create(data)
        return {"id": doc_id, "message": "Report registered"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{report_id}/analyse")
async def analyse_report(report_id: str, user: dict = Depends(get_current_user)):
    """Trigger AI analysis on a report. For text-based reports, pass content in body."""
    try:
        report = reports_service.get(report_id)
        if not report:
            raise HTTPException(status_code=404, detail="Report not found")

        # Update status to processing
        reports_service.update(report_id, {"status": "processing"})

        if report.get("type") == "voice" or str(report.get("name", "")).endswith(".webm") or str(report.get("url", "")).endswith(".webm"):
            analysis = await analyze_audio_report(report.get("url"))
            reports_service.update(report_id, {
                "status": "analysed",
                "need": analysis.get("need"),
                "ai_urgency": analysis.get("urgency"),
                "location": analysis.get("location"),
                "language_detected": analysis.get("language_detected"),
                "population": analysis.get("population"),
            })
            return {"message": "Voice Analysis complete", "analysis": analysis}

        # Handle document text
        report_content = report.get("extracted_text") or f"Report Name: {report.get('name')}\nZone: {report.get('zone')}"
        analysis = await analyze_report(report_content)

        # Store results
        reports_service.update(report_id, {
            "status": "analysed",
            "ai_summary": analysis.get("summary"),
            "ai_urgency": analysis.get("urgency"),
            "ai_needs": analysis.get("key_needs", []),
            "ai_recommendations": analysis.get("recommendations", []),
        })

        return {"message": "Analysis complete", "analysis": analysis}
    except HTTPException:
        raise
    except Exception as e:
        try:
            reports_service.update(report_id, {"status": "failed"})
        except Exception:
            pass
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{report_id}")
async def delete_report(report_id: str, user: dict = Depends(require_role(["NGO Admin", "Coordinator"]))):
    try:
        reports_service.delete(report_id)
        return {"message": "Report deleted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
