from datetime import datetime

from pydantic import BaseModel, Field, ConfigDict


class SensorReading(BaseModel):
    pond_id: str = Field(min_length=1, max_length=36)
    temperature: float = Field(ge=-5, le=50)
    ph: float = Field(ge=0, le=14)
    do: float = Field(ge=0, le=30)
    nitrate: float = Field(ge=0, le=100)
    phosphate: float = Field(ge=0, le=10)
    turbidity: float = Field(ge=0, le=1000)
    salinity: float = Field(ge=0, le=100)
    timestamp: datetime | None = None


class BatchSensorReadings(BaseModel):
    readings: list[SensorReading] = Field(min_length=1, max_length=1000)


class TelemetryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    pond_id: str
    temperature: float
    ph: float
    do: float
    nitrate: float
    phosphate: float
    turbidity: float
    salinity: float
    timestamp: datetime
    source: str


class TelemetryList(BaseModel):
    readings: list[TelemetryOut]
    total: int
    limit: int
    offset: int
