from fastapi import HTTPException, Depends, Security
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from services.firebase_service import get_auth, FirestoreService

security = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Security(security),
) -> dict:
    """Verify Firebase ID token and return decoded claims."""
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")

    token = credentials.credentials
    try:
        auth = get_auth()
        if auth is None:
            # Demo mode — return a mock user
            return {"uid": "demo_user", "email": "demo@ngohelper.com", "name": "Demo User"}
        decoded = auth.verify_id_token(token)
        return decoded
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid or expired token: {str(e)}")


async def get_current_user_with_role(user: dict = Depends(get_current_user)) -> dict:
    users_service = FirestoreService("users")
    try:
        profile = users_service.get(user["uid"])
        if profile and "role" in profile:
            user["role"] = profile["role"]
            user["ngo"] = profile.get("ngoId")
        else:
            user["role"] = "Volunteer"  # default
            user["ngo"] = None
    except Exception:
        user["role"] = "Volunteer"
        user["ngo"] = None
    return user


def require_role(allowed_roles: list[str]):
    def role_checker(user: dict = Depends(get_current_user_with_role)):
        if user.get("uid") == "demo_user":
            return user  # bypass in demo mode
        if user.get("role") not in allowed_roles:
            raise HTTPException(
                status_code=403, 
                detail=f"Forbidden: Requires one of the following roles: {', '.join(allowed_roles)}"
            )
        return user
    return role_checker


# Optional auth — returns None if not authenticated (for public endpoints)
async def get_optional_user(
    credentials: HTTPAuthorizationCredentials = Security(security),
) -> dict | None:
    try:
        return await get_current_user(credentials)
    except HTTPException:
        return None
