from datetime import datetime

from pydantic import BaseModel, Field, ConfigDict

from api.schemas.telemetry import TelemetryOut


class PondCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    location: str | None = Field(default=None, max_length=200)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    area_ha: float = Field(default=0, ge=0, le=100000)
    species: str | None = Field(default=None, max_length=100)


class PondUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    location: str | None = Field(default=None, max_length=200)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    area_ha: float | None = Field(default=None, ge=0, le=100000)
    species: str | None = Field(default=None, max_length=100)


class PondOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    location: str | None
    latitude: float | None
    longitude: float | None
    area_ha: float | None
    species: str | None
    owner_id: str | None
    created_at: datetime


class PondStatusOut(PondOut):
    """Pond enriched with the latest telemetry and a live risk score."""

    latest: TelemetryOut | None = None
    bloom_probability: float | None = None
    risk_level: str | None = None
    last_updated: datetime | None = None
