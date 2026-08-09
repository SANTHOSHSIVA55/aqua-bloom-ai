from datetime import datetime

from pydantic import BaseModel, Field, ConfigDict


class PredictionRequest(BaseModel):
    pond_id: str | None = Field(default=None, max_length=36)
    temperature: float = Field(ge=-5, le=50)
    ph: float = Field(ge=0, le=14)
    do: float = Field(ge=0, le=30)
    nitrate: float = Field(ge=0, le=100)
    phosphate: float = Field(ge=0, le=10)
    turbidity: float = Field(ge=0, le=1000)
    salinity: float = Field(ge=0, le=100)


class PredictionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True, protected_namespaces=())

    id: str
    pond_id: str | None
    bloom_probability: float
    risk_level: str
    growth_rate: float | None
    dominant_factor: str | None
    confidence: float | None
    model_used: str
    model_version: str
    recommendations: list[str] | None
    timestamp: datetime


class PredictionHistory(BaseModel):
    predictions: list[PredictionOut]
    total: int
