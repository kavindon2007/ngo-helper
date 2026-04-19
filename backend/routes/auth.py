from fastapi import APIRouter, Depends, HTTPException
from utils.auth import get_current_user, get_current_user_with_role
from services.firebase_service import FirestoreService

router = APIRouter()
users_service = FirestoreService("users")


@router.get("/me")
async def get_profile(user: dict = Depends(get_current_user_with_role)):
    """Get current user profile."""
    try:
        profile = users_service.get(user["uid"])
        return profile or {
            "uid": user["uid"],
            "email": user.get("email"),
            "name": user.get("name"),
            "role": user.get("role"),
            "ngoId": user.get("ngo"),
        }
    except Exception as e:
        return {"uid": user["uid"], "email": user.get("email"), "role": user.get("role"), "ngoId": user.get("ngo")}


@router.put("/me")
async def update_profile(data: dict, user: dict = Depends(get_current_user)):
    """Update user profile."""
    allowed_fields = {"displayName", "ngoId", "phone", "role"}
    filtered = {k: v for k, v in data.items() if k in allowed_fields}
    try:
        users_service.update(user["uid"], filtered)
        return {"message": "Profile updated"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
