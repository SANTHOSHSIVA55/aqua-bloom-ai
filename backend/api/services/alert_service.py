"""
Alert generation rules. Alerts are evaluated against telemetry + prediction
output and persisted to the database.
"""
from api.core.risk import risk_level


def _make_alert(pond_id: str | None, alert_type: str, level: str, message: str) -> dict:
    return {
        "pond_id": pond_id,
        "alert_type": alert_type,
        "level": level,
        "message": message,
        "read": False,
        "resolved": False,
    }


def evaluate_alerts(payload: dict) -> list[dict]:
    """Build the list of alerts for a prediction/reading payload."""
    alerts = []
    pond_id = payload.get("pond_id")
    prob = payload.get("bloom_probability", 0)
    do_val = payload.get("do")
    temp = payload.get("temperature")
    nitrate = payload.get("nitrate")
    phosphate = payload.get("phosphate")
    turbidity = payload.get("turbidity")

    if prob >= 75:
        alerts.append(_make_alert(pond_id, "bloom_high", "critical", f"CRITICAL: Bloom probability at {prob}% — immediate action required"))
    elif prob >= 55:
        alerts.append(_make_alert(pond_id, "bloom_high", "high", f"HIGH: Bloom probability at {prob}% — action required"))
    elif prob >= 30:
        alerts.append(_make_alert(pond_id, "bloom_medium", "medium", f"WARNING: Bloom probability at {prob}% — monitor closely"))

    if do_val is not None and do_val < 5.0:
        alerts.append(_make_alert(pond_id, "low_do", "high", f"CRITICAL: Dissolved oxygen critically low at {do_val} mg/L"))
    if temp is not None and temp > 30:
        alerts.append(_make_alert(pond_id, "high_temp", "medium", f"WARNING: High temperature recorded: {temp}°C — bloom risk elevated"))
    if nitrate is not None and nitrate > 2.5:
        alerts.append(_make_alert(pond_id, "high_nitrate", "medium", f"WARNING: Nitrate rising: {nitrate} mg/L — approaching threshold"))
    if phosphate is not None and phosphate > 0.4:
        alerts.append(_make_alert(pond_id, "high_phosphate", "medium", f"WARNING: Phosphate elevated: {phosphate} mg/L"))
    if turbidity is not None and turbidity > 50:
        alerts.append(_make_alert(pond_id, "high_turbidity", "medium", f"WARNING: Turbidity elevated: {turbidity} NTU"))

    return alerts


def level_from_probability(probability: float) -> str:
    return risk_level(probability)
