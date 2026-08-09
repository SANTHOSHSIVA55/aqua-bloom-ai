"""
Analytics computed from real database records — never random or fabricated.
"""
from datetime import datetime, timezone
from statistics import mean

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from api.models.alert import Alert
from api.models.pond import Pond
from api.models.prediction import Prediction
from api.models.telemetry import PondData

SEASONS = [
    (3, 4, 5, "Spring"),
    (6, 7, 8, "Monsoon"),
    (9, 10, 11, "Summer"),
    (12, 1, 2, "Winter"),
]


def _season_for(month: int) -> str:
    for lo, hi, _, name in SEASONS:
        if lo <= hi:
            if lo <= month <= hi:
                return name
        elif month >= lo or month <= hi:
            return name
    return "Winter"


def compute_kpis(db: Session, pond_ids: list[str]) -> dict:
    if not pond_ids:
        return {
            "total_predictions": 0,
            "avg_bloom_probability": 0.0,
            "active_alerts": 0,
            "unread_alerts": 0,
            "critical_alerts": 0,
            "total_ponds": 0,
            "monitored_ponds": 0,
            "last_reading_at": None,
        }

    total_predictions = db.scalar(
        select(func.count(Prediction.id)).where(Prediction.pond_id.in_(pond_ids))
    ) or 0
    avg_prob = db.scalar(
        select(func.avg(Prediction.bloom_probability)).where(Prediction.pond_id.in_(pond_ids))
    ) or 0
    active_alerts = db.scalar(
        select(func.count(Alert.id)).where(Alert.pond_id.in_(pond_ids), Alert.resolved.is_(False))
    ) or 0
    unread_alerts = db.scalar(
        select(func.count(Alert.id)).where(Alert.pond_id.in_(pond_ids), Alert.read.is_(False))
    ) or 0
    critical_alerts = db.scalar(
        select(func.count(Alert.id)).where(
            Alert.pond_id.in_(pond_ids), Alert.level == "critical", Alert.resolved.is_(False)
        )
    ) or 0
    total_ponds = len(pond_ids)
    monitored = db.scalar(
        select(func.count(func.distinct(PondData.pond_id))).where(PondData.pond_id.in_(pond_ids))
    ) or 0
    last = db.scalar(
        select(func.max(PondData.timestamp)).where(PondData.pond_id.in_(pond_ids))
    )

    return {
        "total_predictions": total_predictions,
        "avg_bloom_probability": round(float(avg_prob or 0), 2),
        "active_alerts": active_alerts,
        "unread_alerts": unread_alerts,
        "critical_alerts": critical_alerts,
        "total_ponds": total_ponds,
        "monitored_ponds": monitored,
        "last_reading_at": last.isoformat() if last else None,
    }


def monthly_history(db: Session, pond_ids: list[str], months: int = 12) -> list[dict]:
    if not pond_ids:
        return []
    cutoff = datetime.now(timezone.utc).replace(day=1) - _months_offset(months)
    rows = db.execute(
        select(PondData, Prediction)
        .join(Prediction, Prediction.pond_data_id == PondData.id, isouter=True)
        .where(PondData.pond_id.in_(pond_ids), PondData.timestamp >= cutoff)
    ).all()

    grouped: dict[str, list[dict]] = {}
    for reading, prediction in rows:
        month = reading.timestamp.strftime("%Y-%m")
        grouped.setdefault(month, []).append(
            {
                "risk": float(prediction.bloom_probability) if prediction else None,
                "temp": float(reading.temperature),
                "nitrate": float(reading.nitrate),
                "phosphate": float(reading.phosphate),
            }
        )

    ordered_months = []
    base = cutoff
    for _ in range(months):
        ordered_months.append(base.strftime("%Y-%m"))
        base = _add_month(base)

    out = []
    for month in ordered_months:
        items = grouped.get(month, [])
        risks = [i["risk"] for i in items if i["risk"] is not None]
        high_risk_days = sum(1 for r in risks if r >= 55)
        out.append(
            {
                "month": month,
                "avg_bloom_risk": round(mean(risks), 1) if risks else 0.0,
                "high_risk_days": high_risk_days,
                "readings": len(items),
                "avg_temperature": round(mean(i["temp"] for i in items), 1) if items else 0.0,
                "avg_nitrate": round(mean(i["nitrate"] for i in items), 2) if items else 0.0,
                "avg_phosphate": round(mean(i["phosphate"] for i in items), 3) if items else 0.0,
            }
        )
    return out


def seasonal_distribution(db: Session, pond_ids: list[str]) -> list[dict]:
    if not pond_ids:
        return []
    preds = db.scalars(
        select(Prediction).where(Prediction.pond_id.in_(pond_ids))
    ).all()
    buckets: dict[str, list[float]] = {}
    for p in preds:
        season = _season_for(p.timestamp.month)
        buckets.setdefault(season, []).append(float(p.bloom_probability))
    return [
        {
            "season": name,
            "blooms": sum(1 for v in buckets.get(name, []) if v >= 55),
            "avgRisk": round(mean(buckets[name]), 1) if buckets.get(name) else 0.0,
            "maxRisk": round(max(buckets[name]), 1) if buckets.get(name) else 0.0,
        }
        for _, _, _, name in SEASONS
    ]


def correlation_sample(db: Session, pond_ids: list[str], limit: int = 100) -> list[dict]:
    if not pond_ids:
        return []
    rows = db.execute(
        select(PondData, Prediction)
        .join(Prediction, Prediction.pond_data_id == PondData.id, isouter=True)
        .where(PondData.pond_id.in_(pond_ids))
        .order_by(PondData.timestamp.desc())
        .limit(limit)
    ).all()
    return [
        {
            "nitrate": round(float(r.nitrate), 2),
            "bloomProb": int(p.bloom_probability) if p else 0,
            "phosphate": round(float(r.phosphate), 3),
            "temperature": round(float(r.temperature), 1),
        }
        for r, p in rows
    ]


def _months_offset(months: int):
    return __import__("dateutil.relativedelta", fromlist=["relativedelta"]).relativedelta(months=months)


def _add_month(dt: datetime):
    return dt + _months_offset(1)


def recent_alerts(db: Session, pond_ids: list[str], limit: int = 5) -> list[Alert]:
    if not pond_ids:
        return []
    return list(
        db.scalars(
            select(Alert)
            .where(Alert.pond_id.in_(pond_ids))
            .order_by(Alert.created_at.desc())
            .limit(limit)
        ).all()
    )


def pond_counts(db: Session) -> dict[str, int]:
    return {"total": db.scalar(select(func.count(Pond.id))) or 0}
