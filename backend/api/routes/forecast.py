from fastapi import APIRouter, Query
from pydantic import BaseModel
from datetime import datetime, timedelta
import math, random

router = APIRouter()


class ForecastRequest(BaseModel):
    temperature: float = 27.0
    ph: float = 7.5
    do: float = 6.0
    nitrate: float = 1.5
    phosphate: float = 0.25
    turbidity: float = 12.0
    salinity: float = 15.0
    horizon_hours: int = 72


def _base_risk(params: dict) -> float:
    temp_s = max(0, (params["temperature"] - 24) / 14)
    do_s = max(0, (7 - params["do"]) / 7)
    nitrate_s = min(1, params["nitrate"] / 8)
    return min(0.9, temp_s * 0.3 + do_s * 0.35 + nitrate_s * 0.25 + 0.1)


@router.post("/")
def get_forecast(req: ForecastRequest):
    """Generate hourly bloom risk forecast for the given horizon."""
    base = _base_risk(req.dict())
    now = datetime.utcnow()
    points = []
    for h in range(req.horizon_hours + 1):
        # Simulate diurnal + growing trend
        diurnal = math.sin(h / 12 * math.pi) * 0.08
        trend = h * 0.003
        noise = (random.random() - 0.5) * 0.08
        risk = max(5, min(95, round((base + diurnal + trend + noise) * 100)))
        points.append({
            "hour": h,
            "timestamp": (now + timedelta(hours=h)).isoformat(),
            "bloom_risk": risk,
            "risk_level": "Low" if risk < 30 else "Medium" if risk < 65 else "High",
        })

    summary = {
        "24h": points[24]["bloom_risk"] if len(points) > 24 else None,
        "48h": points[48]["bloom_risk"] if len(points) > 48 else None,
        "72h": points[72]["bloom_risk"] if len(points) > 72 else None,
        "peak": max(p["bloom_risk"] for p in points),
        "peak_hour": max(points, key=lambda p: p["bloom_risk"])["hour"],
    }

    return {"forecast": points, "summary": summary, "generated_at": now.isoformat()}


@router.get("/demo")
def demo_forecast(hours: int = Query(72, le=168)):
    """Demo forecast with default parameters."""
    req = ForecastRequest(horizon_hours=hours)
    return get_forecast(req)
