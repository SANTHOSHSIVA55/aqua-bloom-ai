from fastapi import APIRouter
from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List
from api.services.alert_service import evaluate_alerts

router = APIRouter()

_alerts: List[dict] = []


class AlertTrigger(BaseModel):
    pond_id: str
    bloom_probability: float
    risk_level: str
    temperature: Optional[float] = None
    do: Optional[float] = None


@router.post("/trigger")
def trigger_alert(payload: AlertTrigger):
    new_alerts = evaluate_alerts(payload.dict())
    _alerts.extend(new_alerts)
    return {"alerts_generated": len(new_alerts), "alerts": new_alerts}


@router.get("/")
def list_alerts(pond_id: Optional[str] = None, unread_only: bool = False):
    result = _alerts
    if pond_id:
        result = [a for a in result if a.get("pond_id") == pond_id]
    if unread_only:
        result = [a for a in result if not a.get("read")]
    return {"alerts": result[-50:], "total": len(result)}


@router.put("/{alert_id}/read")
def mark_read(alert_id: str):
    for a in _alerts:
        if a.get("id") == alert_id:
            a["read"] = True
            return {"status": "marked read"}
    return {"status": "not found"}
