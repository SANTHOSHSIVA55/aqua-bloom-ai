from fastapi import APIRouter
from datetime import datetime, timedelta
import random, math

router = APIRouter()


def _gen_monthly(months=24):
    now = datetime.utcnow()
    rows = []
    for i in range(months):
        dt = now - timedelta(days=30 * (months - i))
        rows.append({
            "month": dt.strftime("%Y-%m"),
            "avg_bloom_risk": round(20 + math.sin(i / 3) * 18 + random.uniform(-5, 5), 1),
            "bloom_events": random.randint(0, 8),
            "avg_temperature": round(26 + math.sin(i / 6) * 3, 1),
            "avg_nitrate": round(1.2 + math.sin(i / 4) * 0.8 + random.uniform(-0.2, 0.2), 2),
            "avg_phosphate": round(0.22 + math.sin(i / 5) * 0.1, 3),
        })
    return rows


@router.get("/monthly")
def monthly_history(pond_id: str = "pond-01", months: int = 24):
    return {"pond_id": pond_id, "data": _gen_monthly(months)}


@router.get("/bloom-events")
def bloom_events(pond_id: str = "pond-01"):
    events = [
        {"date": "2024-11-12", "pond": pond_id, "peak_risk": 82, "duration_days": 3, "outcome": "Contained"},
        {"date": "2024-10-28", "pond": pond_id, "peak_risk": 91, "duration_days": 5, "outcome": "Partial loss"},
        {"date": "2024-09-14", "pond": pond_id, "peak_risk": 58, "duration_days": 1, "outcome": "Resolved"},
    ]
    return {"events": events, "total": len(events)}
