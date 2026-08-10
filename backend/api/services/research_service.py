"""
Research-pond data service.

Research ponds (``data_type='public_research'``) store their observations in
``telemetry_observations`` as flexible per-parameter metric pairs, unlike demo
ponds whose sensors write one full 7-field reading per timestamp into
``pond_data``. This service reads those rows and flattens them into
chart-ready reading dicts, plus aggregates per-pond provenance stats.

Nothing here invents data: parameters absent from a source dataset stay None
and their provenance (original unit, quality status) is carried alongside.
"""
from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from api.models.dataset import TelemetryObservation
from api.models.pond import Pond

CANONICAL_FIELDS = ["temperature", "ph", "do", "nitrate", "phosphate", "turbidity", "salinity"]

# Source datasets name parameters differently; map them onto the canonical
# chart keys so the dashboard renders real values, not blanks.
PARAMETER_ALIASES = {
    "dissolved_oxygen": "do",
}


def is_research_pond(db: Session, pond_id: str) -> bool:
    return (
        db.scalar(select(Pond.data_type).where(Pond.id == pond_id))
        == "public_research"
    )


def research_stats(db: Session, pond_id: str) -> dict:
    """Per-pond observation aggregate (count, first/last observed_at)."""
    count, first, last = db.execute(
        select(
            func.count(),
            func.min(TelemetryObservation.observed_at),
            func.max(TelemetryObservation.observed_at),
        ).where(TelemetryObservation.pond_id == pond_id)
    ).one()
    return {
        "observation_count": count,
        "first_observed_at": first,
        "last_observed_at": last,
    }


def research_stats_batch(db: Session, pond_ids: list[str]) -> dict[str, dict]:
    """Aggregate stats for many ponds in a single query (avoids N+1)."""
    if not pond_ids:
        return {}
    rows = db.execute(
        select(
            TelemetryObservation.pond_id,
            func.count(),
            func.min(TelemetryObservation.observed_at),
            func.max(TelemetryObservation.observed_at),
        )
        .where(TelemetryObservation.pond_id.in_(pond_ids))
        .group_by(TelemetryObservation.pond_id)
    ).all()
    return {
        pid: {
            "observation_count": count,
            "first_observed_at": first,
            "last_observed_at": last,
        }
        for pid, count, first, last in rows
    }


def research_latest(db: Session, pond_id: str) -> dict | None:
    """Most recent timestamped observation group for a research pond."""
    ts = db.scalar(
        select(TelemetryObservation.observed_at)
        .where(
            TelemetryObservation.pond_id == pond_id,
            TelemetryObservation.observed_at.isnot(None),
        )
        .order_by(TelemetryObservation.observed_at.desc())
        .limit(1)
    )
    if ts is None:
        return None
    rows = db.scalars(
        select(TelemetryObservation)
        .where(
            TelemetryObservation.pond_id == pond_id,
            TelemetryObservation.observed_at == ts,
        )
        .order_by(TelemetryObservation.parameter)
    ).all()
    return _flatten(ts, list(rows))


def research_stream(
    db: Session,
    pond_id: str,
    limit: int = 100,
    offset: int = 0,
    start: datetime | None = None,
    end: datetime | None = None,
) -> tuple[list[dict], int]:
    """Paginate distinct observed timestamps for a pond, flattening each into a
    reading. Rows without a timestamp are excluded (they cannot be plotted)."""
    limit = max(1, min(limit, 500))
    offset = max(0, offset)

    base = select(TelemetryObservation.observed_at).where(
        TelemetryObservation.pond_id == pond_id,
        TelemetryObservation.observed_at.isnot(None),
    )
    if start:
        base = base.where(TelemetryObservation.observed_at >= start)
    if end:
        base = base.where(TelemetryObservation.observed_at <= end)

    total = db.scalar(select(func.count(func.distinct(TelemetryObservation.observed_at))).where(
        TelemetryObservation.pond_id == pond_id,
        TelemetryObservation.observed_at.isnot(None),
    )) or 0

    ts_page = list(
        db.scalars(
            base.distinct()
            .order_by(TelemetryObservation.observed_at.desc())
            .limit(limit)
            .offset(offset)
        ).all()
    )
    if not ts_page:
        return [], total

    rows = db.scalars(
        select(TelemetryObservation)
        .where(
            TelemetryObservation.pond_id == pond_id,
            TelemetryObservation.observed_at.in_(ts_page),
        )
        .order_by(TelemetryObservation.observed_at.desc(), TelemetryObservation.parameter)
    ).all()

    by_ts: dict[datetime, list] = {}
    for row in rows:
        by_ts.setdefault(row.observed_at, []).append(row)

    readings = [_flatten(ts, by_ts[ts]) for ts in ts_page if ts in by_ts]
    return readings, total


def _flatten(ts: datetime, rows: list) -> dict:
    """Group one timestamp's per-parameter rows into a single reading."""
    reading: dict = {"timestamp": ts, "source": "research", "parameters": []}
    for row in rows:
        value = float(row.normalized_value) if row.normalized_value is not None else None
        key = PARAMETER_ALIASES.get(row.parameter, row.parameter)
        reading.setdefault(key, value)
        reading["parameters"].append(
            {
                "parameter": key,
                "value": value,
                "unit": row.normalized_unit,
                "quality_status": row.quality_status,
            }
        )
    for field in CANONICAL_FIELDS:
        reading.setdefault(field, None)
    return reading
