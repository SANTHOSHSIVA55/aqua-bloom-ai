"""
Deterministic 72-hour forecast model.

Produces a reproducible hourly risk curve from a diurnal cycle plus a slowly
rising pressure trend. No randomness: the same inputs always produce the same
output, which makes forecasts cacheable and testable.
"""
import math
from datetime import datetime, timedelta, timezone

from api.core.risk import risk_level

FORECAST_MODEL_NAME = "deterministic-forecast"
FORECAST_MODEL_VERSION = "v1"


def _base_risk(params: dict) -> float:
    temp_s = max(0, (params["temperature"] - 24) / 14)
    do_s = max(0, (7 - params["do"]) / 7)
    nitrate_s = min(1, params["nitrate"] / 8)
    return min(0.9, temp_s * 0.3 + do_s * 0.35 + nitrate_s * 0.25 + 0.1)


def generate_forecast(params: dict) -> dict:
    base = _base_risk(params)
    horizon = int(params["horizon_hours"])
    now = datetime.now(timezone.utc)
    points = []
    for h in range(horizon + 1):
        diurnal = math.sin(h / 12 * math.pi) * 0.08
        trend = h * 0.003
        risk = max(5, min(95, round((base + diurnal + trend) * 100)))

        temperature = round(params["temperature"] + math.sin(h / 6) * 2.0, 1)
        do = round(params["do"] + math.sin(h / 5) * 1.2 - h * 0.01, 1)
        ph = round(params["ph"] + math.sin(h / 7) * 0.3, 2)

        points.append(
            {
                "hour": h,
                "timestamp": (now + timedelta(hours=h)).isoformat(),
                "bloom_risk": risk,
                "risk_level": risk_level(risk),
                "temperature": temperature,
                "do": do,
                "ph": ph,
            }
        )

    peak = max(p["bloom_risk"] for p in points)
    peak_hour = max(points, key=lambda p: p["bloom_risk"])["hour"]
    threshold = next((p["timestamp"] for p in points if p["bloom_risk"] >= 65), None)

    confidence = max(70, round(100 - horizon * 0.15))

    return {
        "generated_at": now.isoformat(),
        "horizon_hours": horizon,
        "model_used": FORECAST_MODEL_NAME,
        "model_version": FORECAST_MODEL_VERSION,
        "data": points,
        "summary": {"peak": peak, "peak_hour": peak_hour, "threshold_time": threshold},
        "confidence": confidence,
    }
