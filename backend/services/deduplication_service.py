import math
from models.zone import ZoneResponse
from services.firebase_service import FirestoreService
from utils.config import get_settings
import google.generativeai as genai
import json
import logging

logger = logging.getLogger(__name__)

# Reusing the haversine formula to calculate distance in km
def haversine(lat1, lon1, lat2, lon2):
    R = 6371.0 # Radius of the Earth in km
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

async def detect_duplicate_dispatches(zone_id: str) -> dict:
    zones_service = FirestoreService("zones")
    
    try:
        target_zone = zones_service.get(zone_id)
        if not target_zone:
            return {"conflict": False, "involved_ngos": [], "ai_recommendation": "Zone not found.", "suggested_lead_ngo": None}
        
        all_zones = zones_service.get_all()
        # Filter for other zones within 2km radius
        nearby_zones = []
        for zone in all_zones:
            if zone["id"] == target_zone["id"]:
                nearby_zones.append(zone)
                continue
            dist = haversine(
                target_zone.get("lat", 0), target_zone.get("lng", 0),
                zone.get("lat", 0), zone.get("lng", 0)
            )
            if dist <= 2.0:
                nearby_zones.append(zone)
                
        # Get unique NGOs involved
        involved_ngos = list(set([z.get("ngo_id") for z in nearby_zones if z.get("ngo_id")]))
        
        if len(involved_ngos) >= 2:
            # Generate AI recommendation
            settings = get_settings()
            genai.configure(api_key=settings.gemini_api_key)
            model = genai.GenerativeModel("gemini-2.5-flash")
            
            prompt = f"""
            Two or more NGOs are dispatching volunteers to overlapping disaster zones within a 2km radius.
            NGOs involved: {', '.join(involved_ngos)}
            Zones in this radius: {', '.join([z.get('name', 'Unknown') for z in nearby_zones])}.
            
            What specific coordination actions should each take to avoid waste and overlapping efforts?
            Recommend one specific lead NGO.
            
            Respond exactly with VALID JSON:
            {{
                "ai_recommendation": "Short 1-2 sentence recommendation",
                "suggested_lead_ngo": "One of the NGOs from the list"
            }}
            """
            
            response = model.generate_content(prompt)
            text = response.text.strip()
            if text.startswith("```"):
                text = text.split("```")[1]
                if text.startswith("json"):
                    text = text[4:]
            try:
                ai_data = json.loads(text)
                return {
                    "conflict": True,
                    "involved_ngos": involved_ngos,
                    "ai_recommendation": ai_data.get("ai_recommendation", "Coordinate through the central crisis dashboard to avoid dual dispatches."),
                    "suggested_lead_ngo": ai_data.get("suggested_lead_ngo", involved_ngos[0])
                }
            except json.JSONDecodeError:
                return {
                    "conflict": True,
                    "involved_ngos": involved_ngos,
                    "ai_recommendation": "Coordinate through the central crisis dashboard to avoid dual dispatches.",
                    "suggested_lead_ngo": involved_ngos[0]
                }

        # No conflict
        return {
            "conflict": False,
            "involved_ngos": involved_ngos,
            "ai_recommendation": "No conflicts detected. Area is handled by a single NGO.",
            "suggested_lead_ngo": involved_ngos[0] if involved_ngos else None
        }

    except Exception as e:
        logger.error(f"Deduplication service error: {e}")
        return {"conflict": False, "involved_ngos": [], "ai_recommendation": f"Error: {e}", "suggested_lead_ngo": None}
