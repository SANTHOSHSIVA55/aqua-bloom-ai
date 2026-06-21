from datetime import datetime
import uuid


def evaluate_alerts(payload: dict) -> list:
    alerts = []
    pond_id = payload.get("pond_id", "unknown")
    prob = payload.get("bloom_probability", 0)
    risk = payload.get("risk_level", "Low")
    do_val = payload.get("do")
    temp = payload.get("temperature")
    ts = datetime.utcnow().isoformat()

    if prob >= 65:
        alerts.append({
            "id": str(uuid.uuid4()),
            "pond_id": pond_id,
            "alert_type": "bloom_high",
            "level": "high",
            "message": f"CRITICAL: Bloom probability at {prob}% — immediate action required",
            "timestamp": ts,
            "read": False,
        })
    elif prob >= 30:
        alerts.append({
            "id": str(uuid.uuid4()),
            "pond_id": pond_id,
            "alert_type": "bloom_medium",
            "level": "medium",
            "message": f"WARNING: Bloom probability at {prob}% — monitor closely",
            "timestamp": ts,
            "read": False,
        })

    if do_val is not None and do_val < 5.0:
        alerts.append({
            "id": str(uuid.uuid4()),
            "pond_id": pond_id,
            "alert_type": "low_do",
            "level": "high",
            "message": f"CRITICAL: Dissolved oxygen critically low at {do_val} mg/L",
            "timestamp": ts,
            "read": False,
        })

    if temp is not None and temp > 30:
        alerts.append({
            "id": str(uuid.uuid4()),
            "pond_id": pond_id,
            "alert_type": "high_temp",
            "level": "medium",
            "message": f"WARNING: High temperature recorded: {temp}°C — bloom risk elevated",
            "timestamp": ts,
            "read": False,
        })

    return alerts
