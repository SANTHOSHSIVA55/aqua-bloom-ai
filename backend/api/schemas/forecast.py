from datetime import datetime

from pydantic import BaseModel, Field, ConfigDict


class ForecastRequest(BaseModel):
    pond_id: str | None = Field(default=None, max_length=36)
    temperature: float = Field(default=27.0, ge=-5, le=50)
    ph: float = Field(default=7.5, ge=0, le=14)
    do: float = Field(default=6.0, ge=0, le=30)
    nitrate: float = Field(default=1.5, ge=0, le=100)
    phosphate: float = Field(default=0.25, ge=0, le=10)
    turbidity: float = Field(default=12.0, ge=0, le=1000)
    salinity: float = Field(default=15.0, ge=0, le=100)
    horizon_hours: int = Field(default=72, ge=1, le=168)


class ForecastPoint(BaseModel):
    hour: int
    timestamp: str
    bloom_risk: int
    risk_level: str
    temperature: float
    do: float
    ph: float


class ForecastSummary(BaseModel):
    peak: int
    peak_hour: int
    threshold_time: str | None


class ForecastOut(BaseModel):
    model_config = ConfigDict(from_attributes=True, protected_namespaces=())

    id: str | None = None
    pond_id: str | None
    generated_at: datetime
    horizon_hours: int
    model_used: str
    model_version: str
    data: list[ForecastPoint]
    summary: ForecastSummary
    confidence: float | None = None
