from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional, Dict, List
import math

router = APIRouter()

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
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

@router.post("/optimize")
async def optimize_route(body: RouteRequest):
    dist = haversine(body.origin, body.destination)
    snap = body.traffic_snapshot or []
    avg_density = (
        sum(t.get("metrics", {}).get("density", 0.3) for t in snap) / len(snap)
        if snap else 0.3
    )
    avg_speed = max(10, 60 * (1 - avg_density))
    est_min = round((dist / avg_speed) * 60)
    level = "heavy" if avg_density > 0.6 else "moderate" if avg_density > 0.3 else "light"
    return {
        "origin": body.origin, "destination": body.destination,
        "distance_km": round(dist, 2), "estimated_minutes": est_min,
        "congestion_level": level, "avg_speed_kmh": round(avg_speed, 1),
        "waypoints": [body.origin, body.destination],
        "warnings": ["High congestion detected"] if avg_density > 0.6 else [],
        "mode": body.mode, "source": "ml_service",
    }
