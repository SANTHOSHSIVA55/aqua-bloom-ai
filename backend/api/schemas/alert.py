from datetime import datetime

from pydantic import BaseModel, Field, ConfigDict


class AlertTrigger(BaseModel):
    pond_id: str | None = Field(default=None, max_length=36)
    bloom_probability: float = Field(ge=0, le=100)
    risk_level: str = Field(pattern="low|medium|high|critical")
    temperature: float | None = Field(default=None, ge=-50, le=100)
    do: float | None = Field(default=None, ge=0, le=30)


class AlertUpdate(BaseModel):
    read: bool | None = None
    resolved: bool | None = None


class AlertOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    pond_id: str | None
    alert_type: str
    level: str
    message: str
    read: bool
    resolved: bool
    created_at: datetime


class AlertList(BaseModel):
    alerts: list[AlertOut]
    total: int
    unread: int
