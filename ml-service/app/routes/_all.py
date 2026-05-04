from fastapi import APIRouter, Request
from pydantic import BaseModel
from typing import Optional, Dict, Any, List
import logging
import math

logger = logging.getLogger(__name__)

# ─── Health Router ─────────────────────────────────────────────────────────────
health_router = APIRouter()

@health_router.get("/health")
async def health(request: Request):
    ms = request.app.state.model_service
    return {
        "status": "healthy",
        "model_loaded": ms._is_loaded,
        "model_version": ms.model_version,
    }

# ─── Model Info Router ─────────────────────────────────────────────────────────
model_router = APIRouter()

@model_router.get("/metrics")
async def get_metrics(request: Request):
    ms = request.app.state.model_service
    return {
        "model_version": ms.model_version,
        "metrics": ms.metrics,
        "features": ms._feature_names(),
        "model_loaded": ms._is_loaded,
    }

@model_router.post("/retrain")
async def retrain(request: Request):
    ms = request.app.state.model_service
    ms._train_default_model()
    return {"status": "retrained", "metrics": ms.metrics}

# ─── Routing Router ────────────────────────────────────────────────────────────
route_router = APIRouter()

class RouteRequest(BaseModel):
    origin: Dict[str, float]
    destination: Dict[str, float]
    mode: str = "fastest"
    traffic_snapshot: Optional[List[Dict]] = None

def haversine(c1, c2):
    R = 6371
    lat1, lon1 = math.radians(c1["lat"]), math.radians(c1["lng"])
    lat2, lon2 = math.radians(c2["lat"]), math.radians(c2["lng"])
    dlat, dlon = lat2 - lat1, lon2 - lon1
    a = math.sin(dlat/2)**2 + math.cos(lat1)*math.cos(lat2)*math.sin(dlon/2)**2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))

@route_router.post("/optimize")
async def optimize_route(body: RouteRequest):
    dist = haversine(body.origin, body.destination)
    traffic_snapshot = body.traffic_snapshot or []
    avg_density = (
        sum(t.get("metrics", {}).get("density", 0.3) for t in traffic_snapshot) / len(traffic_snapshot)
        if traffic_snapshot else 0.3
    )
    avg_speed = max(10, 60 * (1 - avg_density))
    est_minutes = round((dist / avg_speed) * 60)

    level = "heavy" if avg_density > 0.6 else "moderate" if avg_density > 0.3 else "light"
    warnings = ["High congestion - consider alternate route"] if avg_density > 0.6 else []

    return {
        "origin": body.origin,
        "destination": body.destination,
        "distance_km": round(dist, 2),
        "estimated_minutes": est_minutes,
        "congestion_level": level,
        "avg_speed_kmh": round(avg_speed, 1),
        "waypoints": [body.origin, body.destination],
        "warnings": warnings,
        "mode": body.mode,
        "source": "ml_service",
    }

# Export all routers with proper names
router = health_router  # health is imported directly
