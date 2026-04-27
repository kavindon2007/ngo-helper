from fastapi import APIRouter, Depends, HTTPException
from utils.auth import get_current_user, require_role
from services.firebase_service import FirestoreService
import random
from datetime import datetime, timedelta

router = APIRouter()
zones_service = FirestoreService("zones")
volunteers_service = FirestoreService("volunteers")
reports_service = FirestoreService("reports")
alerts_service = FirestoreService("alerts")

router = APIRouter()


def _mock_timeseries(days: int, base: int, variance: int):
    """Generate mock time-series data."""
    result = []
    for i in range(days):
        date = (datetime.now() - timedelta(days=days - i)).strftime("%b %d")
        result.append({"date": date, "value": base + random.randint(-variance, variance)})
    return result


@router.get("/overview")
async def get_overview(user: dict = Depends(get_current_user)):
    """Aggregated dashboard KPIs."""
    try:
        zones = zones_service.get_all()
        volunteers = volunteers_service.get_all()
        
        total_zones = len(zones)
        critical_zones = len([z for z in zones if z.get("severity") == "critical"])
        total_volunteers = len(volunteers)
        deployed_volunteers = len([v for v in volunteers if v.get("status") == "deployed"])
        
        # Real-time metrics
        total_affected = sum([z.get("population", 0) for z in zones])
        
        return {
            "total_zones": total_zones,
            "critical_zones": critical_zones,
            "total_volunteers": total_volunteers,
            "deployed_volunteers": deployed_volunteers,
            "total_alerts_today": 12, # Still fixed until alert history is added
            "avg_response_time_min": 18,
            "ngo_count": len(set([z.get("ngo") for z in zones if z.get("ngo")])),
            "total_affected": total_affected,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/volunteers")
async def get_volunteer_stats(days: int = 7, user: dict = Depends(get_current_user)):
    """Volunteer mobilization trend."""
    volunteer_trend = [
        {"day": "Apr 11", "volunteers": 180, "deployed": 120},
        {"day": "Apr 12", "volunteers": 420, "deployed": 310},
        {"day": "Apr 13", "volunteers": 980, "deployed": 740},
        {"day": "Apr 14", "volunteers": 1640, "deployed": 1280},
        {"day": "Apr 15", "volunteers": 2100, "deployed": 1760},
        {"day": "Apr 16", "volunteers": 2640, "deployed": 2180},
        {"day": "Apr 17", "volunteers": 2840, "deployed": 2340},
    ]
    return {"trend": volunteer_trend[-days:], "days": days}


@router.get("/zones")
async def get_zone_stats(user: dict = Depends(get_current_user)):
    """Resource levels per zone."""
    try:
        zones = zones_service.get_all()
        return {
            "zones": [
                {
                    "zone": z.get("name", "Unknown"),
                    "water": z.get("water", 0),
                    "food": z.get("food", 0),
                    "medical": z.get("medical", 0),
                    "shelter": z.get("shelter", 0)
                } for z in zones
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/resources")
async def get_resource_flow(days: int = 30, user: dict = Depends(get_current_user)):
    """Resource distribution flow over time."""
    return {"data": _mock_timeseries(min(days, 30), base=65, variance=20), "days": days}


@router.get("/alerts")
async def get_alert_timeline(days: int = 1, user: dict = Depends(get_current_user)):
    """Alert frequency timeline."""
    timeline = [
        {"hour": f"{h:02d}:00", "alerts": max(0, int(8 * abs(hash(str(h * days))) % 15 - 3))}
        for h in range(0, 24, 2)
    ]
    return {"timeline": timeline, "days": days}

@router.post("/trigger-burnout-check")
async def trigger_burnout_check(user: dict = Depends(require_role(["NGO Admin", "Coordinator"]))):
    """Macro-analysis: Identify volunteers experiencing prolonged high-severity load parameters natively."""
    try:
        active_volunteers = volunteers_service.get_all(filters=[["status", "==", "deployed"]])
        active_zones = zones_service.get_all()
        # Fallback to empty if missing
        if not active_volunteers: active_volunteers = []
        if not active_zones: active_zones = []
        
        # Map zones to dict mapping for quick O(1) severity extraction
        zone_map = {z.get("id"): z for z in active_zones}
        
        severity_weights = {"critical": 8, "high": 5, "medium": 3, "low": 1, "stable": 0}
        
        flags = 0
        for vol in active_volunteers:
            zone_id = vol.get("zone_id")
            if not zone_id: continue
            
            zone_data = zone_map.get(zone_id, {})
            zone_severity = zone_data.get("severity", "stable")
            
            # Simulated load: Tasks (2 default mock) + Hours active (mocked against experience) + Severity weight
            tasks_mock = 3 
            hours_mock = vol.get("experience", 4) * 1.5 
            severity_score = severity_weights.get(zone_severity, 0)
            
            load_score = tasks_mock + hours_mock + severity_score
            
            if load_score >= 12:  # High capacity operational threshold hit
                alerts_service.create({
                    "title": "Volunteer Burnout Risk",
                    "message": f"Volunteer {vol.get('name')} operating past safe structural load in {vol.get('zone_name')}. Recommend shift rotation immediately.",
                    "severity": "high",
                    "type": "Burnout alert",
                    "zone_id": zone_id,
                    "zone_name": vol.get("zone_name"),
                    "created_at": datetime.utcnow().isoformat()
                })
                flags += 1
                
        return {"message": f"Burnout check processed natively. Raised {flags} alarms.", "alerts_raised": flags}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/trigger-data-gaps")
async def trigger_data_gaps(user: dict = Depends(require_role(["NGO Admin", "Coordinator"]))):
    """Macro-analysis: Locate active operation zones suffering from intelligence trace blackouts."""
    try:
        active_zones = zones_service.get_all()
        recent_reports = reports_service.get_all()
        
        if not active_zones: active_zones = []
        if not recent_reports: recent_reports = []
        
        flags = 0
        for zone in active_zones:
            severity = zone.get("severity", "stable")
            # Only monitor critical and high threat domains for aggressive gap detection
            if severity in ["critical", "high"]:
                zone_name = zone.get("name")
                
                # Check recent reports against this zone name logic safely
                reports_in_zone = [r for r in recent_reports if r.get("zone") == zone_name]
                
                # We determine low updates if there hasn't been significant documentation pushed recently (mimicking low array depth)
                if len(reports_in_zone) < 2:
                    alerts_service.create({
                        "title": "Intelligence Blackout Warning",
                        "message": f"Data blind zone: Unsafe lack of updates received from {zone_name} relative to risk factor.",
                        "severity": "critical" if severity == "critical" else "medium",
                        "type": "Data blind zone alert",
                        "zone_id": zone.get("id"),
                        "zone_name": zone_name,
                        "created_at": datetime.utcnow().isoformat()
                    })
                    flags += 1
                    
        return {"message": f"Data Gap analysis processed natively. Raised {flags} alarms.", "alerts_raised": flags}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
