from fastapi import APIRouter
from pydantic import BaseModel
from datetime import datetime
from typing import Optional

router = APIRouter()

_readings = []  # in-memory store for demo


class SensorReading(BaseModel):
    pond_id: str = "pond-01"
    temperature: float
    ph: float
    do: float
    nitrate: float
    phosphate: float
    turbidity: float
    salinity: float
    timestamp: Optional[str] = None


@router.post("/")
def log_sensor(reading: SensorReading):
    reading.timestamp = reading.timestamp or datetime.utcnow().isoformat()
    _readings.append(reading.dict())
    if len(_readings) > 10000:
        _readings.pop(0)
    return {"status": "logged", "count": len(_readings), "timestamp": reading.timestamp}


@router.get("/latest")
def latest(pond_id: str = "pond-01"):
    pond_readings = [r for r in _readings if r["pond_id"] == pond_id]
    if not pond_readings:
        return {"message": "No data yet — use POST /sensor-data to log readings"}
    return pond_readings[-1]


@router.get("/stream")
def stream(pond_id: str = "pond-01", limit: int = 100):
    pond_readings = [r for r in _readings if r["pond_id"] == pond_id]
    return {"readings": pond_readings[-limit:], "count": len(pond_readings)}
