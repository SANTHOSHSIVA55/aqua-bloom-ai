"""
Telemetry persistence: idempotent logging (dedupe by pond_id + timestamp),
latest reading, and paginated/date-filtered history.
"""
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from api.core.config import settings
from api.models.telemetry import PondData

TELEMETRY_FIELDS = ["temperature", "ph", "do", "nitrate", "phosphate", "turbidity", "salinity"]


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _to_decimal(value: float, places: int = 2) -> Decimal:
    return Decimal(f"{value:.{places}f}")


def log_reading(db: Session, pond_id: str, values: dict, source: str = "sensor", timestamp: datetime | None = None) -> PondData:
    ts = timestamp or utcnow()
    # Idempotent ingestion: skip duplicate (pond_id, timestamp).
    existing = db.scalar(
        select(PondData).where(PondData.pond_id == pond_id, PondData.timestamp == ts)
    )
    if existing:
        return existing

    reading = PondData(
        pond_id=pond_id,
        temperature=_to_decimal(values["temperature"]),
        ph=_to_decimal(values["ph"]),
        do=_to_decimal(values["do"], 2),
        nitrate=_to_decimal(values["nitrate"], 3),
        phosphate=_to_decimal(values["phosphate"], 4),
        turbidity=_to_decimal(values["turbidity"], 2),
        salinity=_to_decimal(values["salinity"], 2),
        timestamp=ts,
        source=source,
    )
    db.add(reading)
    db.flush()
    return reading


def latest_reading(db: Session, pond_id: str) -> PondData | None:
    return db.scalar(
        select(PondData)
        .where(PondData.pond_id == pond_id)
        .order_by(PondData.timestamp.desc())
        .limit(1)
    )


def stream_readings(
    db: Session,
    pond_id: str,
    limit: int = settings.DEFAULT_PAGE_SIZE,
    offset: int = 0,
    start: datetime | None = None,
    end: datetime | None = None,
) -> tuple[list[PondData], int]:
    limit = max(1, min(limit, settings.MAX_PAGE_SIZE))
    offset = max(0, offset)
    stmt = select(PondData).where(PondData.pond_id == pond_id)
    if start:
        stmt = stmt.where(PondData.timestamp >= start)
    if end:
        stmt = stmt.where(PondData.timestamp <= end)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(
        stmt.order_by(PondData.timestamp.desc()).limit(limit).offset(offset)
    ).all()
    return list(rows), total
