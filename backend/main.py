from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn
import logging

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

from routes import auth, zones, volunteers, reports, ai, analytics, causal_analysis, demo, config

app = FastAPI(
    title="NGO HELPER API",
    description="Multi-NGO Disaster Coordination Intelligence Platform — Backend API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS configuration
from utils.config import get_settings
settings = get_settings()
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins.split(','),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(zones.router, prefix="/api/zones", tags=["Zones"])
app.include_router(volunteers.router, prefix="/api/volunteers", tags=["Volunteers"])
app.include_router(reports.router, prefix="/api/reports", tags=["Reports"])
app.include_router(ai.router, prefix="/api/ai", tags=["AI / Gemini"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["Analytics"])
app.include_router(causal_analysis.router, tags=["Causal Analysis"])
app.include_router(demo.router, prefix="/api/demo", tags=["Demo Controls"])
app.include_router(config.router, prefix="/api/config", tags=["Configuration"])

@app.get("/", tags=["Health"])
async def root():
    return {"message": "NGO HELPER API is running", "version": "1.0.0"}


@app.get("/health", tags=["Health"])
async def health_check():
    return {"status": "healthy", "service": "NGO HELPER API"}


@app.get("/api/health", tags=["Health"])
async def api_health_check():
    import os
    import time
    from utils.config import get_settings
    from services.firebase_service import FirestoreService
    
    settings = get_settings()
    
    # Check Firebase connectivity & latency
    firebase_connected = False
    firebase_latency = 0
    try:
        start_time = time.time()
        # Just ping a tiny read to verify real connectivity
        zones_service = FirestoreService("zones")
        zones_count = len(zones_service.get_all() or [])
        volunteers_count = len(FirestoreService("users").get_all() or [])
        reports_count = len(FirestoreService("reports").get_all() or [])
        
        firebase_latency = int((time.time() - start_time) * 1000)
        firebase_connected = True
    except Exception as e:
        zones_count = 0
        volunteers_count = 0
        reports_count = 0

    gemini_status = bool(settings.gemini_api_key)
    # Check if Gemini key is structurally somewhat valid
    if gemini_status and settings.gemini_api_key.startswith("AIza"):
        gemini_model = "gemini-2.5-flash"
    else:
        gemini_model = "gemini-2.5-flash"
        if not gemini_status:
            gemini_model = "none"

    status = "ok"
    if not firebase_connected or not gemini_status:
        status = "degraded"
    if not firebase_connected and not gemini_status:
        status = "down"

    return {
        "status": status,
        "firebase": {
            "connected": firebase_connected,
            "latency_ms": firebase_latency
        },
        "gemini": {
            "connected": gemini_status,
            "model": gemini_model
        },
        "adk_agents": {
            "initialized": True,
            "agents": ["parser", "scorer", "matcher"]
        },
        "data_counts": {
            "zones": zones_count,
            "volunteers": volunteers_count,
            "reports": reports_count
        }
    }


@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    return JSONResponse(
        status_code=500,
        content={"detail": f"Internal server error: {str(exc)}"},
    )


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
