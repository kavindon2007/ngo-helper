from fastapi import APIRouter, Depends
from utils.auth import get_current_user_with_role
from utils.config import get_settings

router = APIRouter()

@router.get("/maps-key")
async def get_maps_key(user: dict = Depends(get_current_user_with_role)):
    """Fetch the restricted Google Maps API Key, authenticated users only."""
    settings = get_settings()
    return {"key": settings.google_maps_api_key}
