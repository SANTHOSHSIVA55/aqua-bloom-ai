from datetime import datetime

from pydantic import BaseModel, ConfigDict

from api.schemas.alert import AlertOut


class KPIsOut(BaseModel):
    total_predictions: int
    avg_bloom_probability: float
    active_alerts: int
    unread_alerts: int
    critical_alerts: int
    total_ponds: int
    monitored_ponds: int
    last_reading_at: datetime | None


class MonthlyPoint(BaseModel):
    month: str
    avg_bloom_risk: float
    high_risk_days: int
    readings: int
    avg_temperature: float
    avg_nitrate: float
    avg_phosphate: float


class SeasonalPoint(BaseModel):
    season: str
    blooms: int
    avgRisk: float
    maxRisk: float


class CorrelationPoint(BaseModel):
    nitrate: float
    bloomProb: int
    phosphate: float
    temperature: float


class AnalyticsOut(BaseModel):
    kpis: KPIsOut
    recent_alerts: list[AlertOut]
