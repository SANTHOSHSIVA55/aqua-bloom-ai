from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from api.core.database import get_db
from api.core.deps import ensure_pond_accessible, get_current_user
from api.models.telemetry import PondData
from api.models.user import User
from api.schemas.telemetry import BatchSensorReadings, SensorReading, TelemetryList, TelemetryOut
from api.services.telemetry_service import log_reading, stream_readings

router = APIRouter(prefix="/sensor-data", tags=["Sensor Data"])


@router.post("/", status_code=status.HTTP_201_CREATED)
def log_sensor(
    reading: SensorReading,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    ensure_pond_accessible(db, user, reading.pond_id)
    stored = log_reading(db, reading.pond_id, reading.model_dump(exclude={"pond_id", "timestamp"}), timestamp=reading.timestamp)
    db.commit()
    db.refresh(stored)
    return {"status": "logged", "id": stored.id, "timestamp": stored.timestamp.isoformat()}


@router.post("/batch", status_code=status.HTTP_201_CREATED)
def log_batch(
    body: BatchSensorReadings,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    logged = 0
    skipped = 0
    for reading in body.readings:
        ensure_pond_accessible(db, user, reading.pond_id)
        ts = reading.timestamp
        if ts and db.scalar(select(PondData).where(PondData.pond_id == reading.pond_id, PondData.timestamp == ts)):
            skipped += 1
            continue
        log_reading(db, reading.pond_id, reading.model_dump(exclude={"pond_id", "timestamp"}), timestamp=ts)
        logged += 1
    db.commit()
    return {"status": "logged", "logged": logged, "skipped": skipped}


@router.get("/latest", response_model=TelemetryOut)
def latest(
    pond_id: str = Query(min_length=1, max_length=36),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    ensure_pond_accessible(db, user, pond_id)
    reading = db.query(PondData).filter(PondData.pond_id == pond_id).order_by(PondData.timestamp.desc()).first()
    if reading is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No telemetry recorded for this pond yet")
    return reading


@router.get("/stream", response_model=TelemetryList)
def stream(
    pond_id: str = Query(min_length=1, max_length=36),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    start: str | None = Query(default=None),
    end: str | None = Query(default=None),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    ensure_pond_accessible(db, user, pond_id)
    from datetime import datetime

    start_dt = datetime.fromisoformat(start) if start else None
    end_dt = datetime.fromisoformat(end) if end else None
    rows, total = stream_readings(db, pond_id, limit=limit, offset=offset, start=start_dt, end=end_dt)
    return TelemetryList(readings=[TelemetryOut.model_validate(r) for r in rows], total=total, limit=limit, offset=offset)
