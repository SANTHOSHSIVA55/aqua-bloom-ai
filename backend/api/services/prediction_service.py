"""
Prediction orchestration: runs the ML model, persists the prediction, and
generates any alerts triggered by the result.
"""
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from api.models.alert import Alert
from api.models.prediction import Prediction
from api.models.telemetry import PondData
from api.services.alert_service import evaluate_alerts
from api.services import model_service


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def run_prediction(db: Session, pond_id: str | None, params: dict) -> tuple[dict, Prediction, list[Alert]]:
    result = model_service.predict_bloom(params)
    timestamp = utcnow()

    pond_data_id = None
    if pond_id:
        reading = db.query(PondData).filter(PondData.pond_id == pond_id).order_by(PondData.timestamp.desc()).first()
        pond_data_id = reading.id if reading else None

    prediction = Prediction(
        pond_id=pond_id,
        pond_data_id=pond_data_id,
        bloom_probability=result["bloom_probability"],
        risk_level=result["risk_level"],
        growth_rate=result.get("growth_rate"),
        dominant_factor=result.get("dominant_factor"),
        confidence=result.get("confidence"),
        model_used=result["model_used"],
        model_version=result.get("model_version", "v1"),
        recommendations=result.get("recommendations"),
        timestamp=timestamp,
    )
    db.add(prediction)

    payload = {"pond_id": pond_id, **params}
    payload.update(
        {
            "bloom_probability": result["bloom_probability"],
            "risk_level": result["risk_level"],
        }
    )
    alerts = []
    for alert_data in evaluate_alerts(payload):
        alert = Alert(**alert_data, created_at=utcnow())
        db.add(alert)
        alerts.append(alert)

    db.commit()
    db.refresh(prediction)
    return result, prediction, alerts
