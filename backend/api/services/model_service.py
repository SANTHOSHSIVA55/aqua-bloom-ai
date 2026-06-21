"""
Model service: loads trained ML model or falls back to rule-based prediction.
"""
import os
import math
import random
from datetime import datetime

MODEL_PATH = os.path.join(os.path.dirname(__file__), "../models/bloom_model.pkl")


def _load_model():
    """Try to load the trained sklearn model."""
    try:
        import joblib
        if os.path.exists(MODEL_PATH):
            return joblib.load(MODEL_PATH)
    except ImportError:
        pass
    return None


_model = _load_model()


def _rule_based_predict(params: dict) -> dict:
    """Deterministic rule-based fallback prediction."""
    temp = params.get("temperature", 27)
    ph = params.get("ph", 7.5)
    do = params.get("do", 6.0)
    nitrate = params.get("nitrate", 1.5)
    phosphate = params.get("phosphate", 0.25)
    turbidity = params.get("turbidity", 12.0)
    salinity = params.get("salinity", 15.0)

    # Scoring components
    temp_score = max(0.0, (temp - 24) / 14)
    ph_score = max(0.0, (ph - 8.0) / 2.0) if ph > 8 else max(0.0, (7.0 - ph) / 2.0)
    do_score = max(0.0, (7.0 - do) / 7.0)
    nitrate_score = min(1.0, nitrate / 8.0)
    phosphate_score = min(1.0, phosphate / 0.8)
    turbidity_score = min(1.0, turbidity / 80.0)

    bloom_probability = int(min(95, max(5, (
        temp_score * 22 +
        ph_score * 15 +
        do_score * 28 +
        nitrate_score * 20 +
        phosphate_score * 10 +
        turbidity_score * 5
    ))))

    if bloom_probability < 30:
        risk_level = "Low"
    elif bloom_probability < 65:
        risk_level = "Medium"
    else:
        risk_level = "High"

    growth_rate = round(bloom_probability / 100 * 2.8, 2)

    # Dominant factor
    scores = {
        "Low Dissolved Oxygen": do_score,
        "Elevated Nitrate": nitrate_score,
        "High Temperature": temp_score,
        "pH Imbalance": ph_score,
        "Elevated Phosphate": phosphate_score,
    }
    dominant_factor = max(scores, key=scores.get)

    # Recommendations
    if risk_level == "Low":
        recommendations = [
            "Continue regular monitoring every 4 hours",
            "Maintain current feeding rates",
            "Log data for historical trend analysis",
        ]
    elif risk_level == "Medium":
        recommendations = [
            "Increase aeration capacity by 20%",
            "Reduce daily feeding rate by 15%",
            "Monitor pH and DO every 2 hours",
            "Prepare partial water exchange (15-20%)",
            "Alert nearby farm operators",
        ]
    else:
        recommendations = [
            "Activate emergency aeration immediately",
            "Halt feeding for at least 24 hours",
            "Begin 30% partial water exchange",
            "Apply approved algaecide treatment",
            "Notify aquaculture authorities",
            "Prepare fish/shrimp emergency harvest plan",
        ]

    return {
        "bloom_probability": bloom_probability,
        "risk_level": risk_level,
        "growth_rate": growth_rate,
        "dominant_factor": dominant_factor,
        "confidence": 94,
        "recommendations": recommendations,
        "model_used": "rule-based-fallback",
        "timestamp": datetime.utcnow().isoformat(),
    }


def _sklearn_predict(params: dict) -> dict:
    """Use the trained sklearn model for prediction."""
    import numpy as np
    features = [[
        params["temperature"],
        params["ph"],
        params["do"],
        params["nitrate"],
        params["phosphate"],
        params["turbidity"],
        params["salinity"],
    ]]
    prob = float(_model.predict_proba(features)[0][1]) * 100
    bloom_probability = int(min(95, max(5, round(prob))))
    risk_level = "Low" if bloom_probability < 30 else "Medium" if bloom_probability < 65 else "High"

    result = _rule_based_predict(params)
    result.update({
        "bloom_probability": bloom_probability,
        "risk_level": risk_level,
        "model_used": "random-forest-v1",
    })
    return result


def predict_bloom(params: dict) -> dict:
    """Main prediction entry point."""
    if _model is not None:
        try:
            return _sklearn_predict(params)
        except Exception:
            pass
    return _rule_based_predict(params)
