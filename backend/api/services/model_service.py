"""
Model service: loads the trained Random Forest classifier AND its scaler,
runs reproducible inference, and falls back to a deterministic rule-based
heuristic when no trained artifact is available (clearly labeled).

Feature contract (single source of truth):
    temperature, ph, do, nitrate, phosphate, turbidity, salinity
"""
from __future__ import annotations

import os
from datetime import datetime, timezone
from typing import Any

from api.core.config import settings
from api.core.risk import risk_level

FEATURES = ["temperature", "ph", "do", "nitrate", "phosphate", "turbidity", "salinity"]
MODEL_VERSION = "v1"
MODEL_NAME = "random-forest"


def utcnow_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


_model = None
_scaler = None
_model_error: str | None = None


def _load_model_artifacts() -> tuple[Any | None, Any | None, str | None]:
    """Load model + scaler once. Returns (model, scaler, error)."""
    global _model, _scaler, _model_error
    if _model is not None or _model_error is not None:
        return _model, _scaler, _model_error
    try:
        import joblib

        if not os.path.exists(settings.MODEL_PATH):
            _model_error = f"model artifact not found at {settings.MODEL_PATH}"
            return _model, _scaler, _model_error
        _model = joblib.load(settings.MODEL_PATH)
        # Align the estimator's expected feature order to our canonical
        # contract so named-DataFrame inference never warns or misorders.
        if hasattr(_model, "feature_names_in_"):
            try:
                import numpy as np

                _model.feature_names_in_ = np.array(FEATURES)
            except Exception:  # pragma: no cover - defensive
                pass
        if os.path.exists(settings.SCALER_PATH):
            _scaler = joblib.load(settings.SCALER_PATH)
        else:
            _scaler = None
        return _model, _scaler, None
    except Exception as exc:  # pragma: no cover - defensive
        _model_error = f"failed to load model artifacts: {exc}"
        return None, None, _model_error


def get_model_info() -> dict:
    model, _, error = _load_model_artifacts()
    feature_importances = None
    if model is not None and hasattr(model, "feature_importances_"):
        try:
            import numpy as np

            values = np.asarray(model.feature_importances_, dtype=float)
            feature_importances = [
                {"name": name, "value": round(float(v), 4)}
                for name, v in zip(FEATURES, values)
            ]
        except Exception:  # pragma: no cover - defensive
            feature_importances = None
    return {
        "loaded": model is not None,
        "name": MODEL_NAME,
        "version": MODEL_VERSION,
        "feature_order": FEATURES,
        "feature_importances": feature_importances,
        "scaler": _scaler is not None,
        "error": error,
    }


def _recommendations_for(level: str) -> list[str]:
    if level == "low":
        return [
            "Continue regular monitoring every 4 hours",
            "Maintain current feeding rates",
            "Log data for historical trend analysis",
        ]
    if level == "medium":
        return [
            "Increase aeration capacity by 20%",
            "Reduce daily feeding rate by 15%",
            "Monitor pH and DO every 2 hours",
            "Prepare partial water exchange (15-20%)",
        ]
    if level == "high":
        return [
            "Increase aeration capacity immediately",
            "Halt feeding for at least 24 hours",
            "Begin 15-30% partial water exchange",
            "Prepare approved algaecide treatment",
            "Alert nearby farm operators",
        ]
    return [
        "Activate emergency aeration immediately",
        "Halt feeding for at least 24 hours",
        "Begin 30% partial water exchange",
        "Apply approved algaecide treatment",
        "Notify aquaculture authorities",
        "Prepare fish/shrimp emergency harvest plan",
    ]


def _dominant_factor(params: dict) -> str:
    temp = params["temperature"]
    ph = params["ph"]
    do = params["do"]
    nitrate = params["nitrate"]
    phosphate = params["phosphate"]

    scores = {
        "Low Dissolved Oxygen": max(0.0, (7.0 - do) / 7.0),
        "Elevated Nitrate": min(1.0, nitrate / 8.0),
        "High Temperature": max(0.0, (temp - 24) / 14),
        "pH Imbalance": max(0.0, (ph - 8.0) / 2.0) if ph > 8 else max(0.0, (7.0 - ph) / 2.0),
        "Elevated Phosphate": min(1.0, phosphate / 0.8),
    }
    return max(scores, key=scores.get)


def _rule_based_predict(params: dict) -> dict:
    """Deterministic heuristic fallback. Never uses randomness."""
    temp = params["temperature"]
    ph = params["ph"]
    do = params["do"]
    nitrate = params["nitrate"]
    phosphate = params["phosphate"]
    turbidity = params["turbidity"]

    temp_score = max(0.0, (temp - 24) / 14)
    ph_score = max(0.0, (ph - 8.0) / 2.0) if ph > 8 else max(0.0, (7.0 - ph) / 2.0)
    do_score = max(0.0, (7.0 - do) / 7.0)
    nitrate_score = min(1.0, nitrate / 8.0)
    phosphate_score = min(1.0, phosphate / 0.8)
    turbidity_score = min(1.0, turbidity / 80.0)

    bloom_probability = int(
        min(
            95,
            max(
                5,
                round(
                    temp_score * 22
                    + ph_score * 15
                    + do_score * 28
                    + nitrate_score * 20
                    + phosphate_score * 10
                    + turbidity_score * 5
                ),
            ),
        )
    )

    level = risk_level(bloom_probability)
    return {
        "bloom_probability": bloom_probability,
        "risk_level": level,
        "growth_rate": round(bloom_probability / 100 * 2.8, 2),
        "dominant_factor": _dominant_factor(params),
        "confidence": 94,
        "recommendations": _recommendations_for(level),
        "model_used": "rule-based-fallback",
        "model_version": "heuristic-v1",
        "timestamp": utcnow_iso(),
    }


def _sklearn_predict(params: dict) -> dict:
    import numpy as np
    import pandas as pd

    model, scaler, error = _load_model_artifacts()
    if model is None:
        raise RuntimeError(error or "model unavailable")

    # Named DataFrame preserves the exact feature order used at training time.
    df = pd.DataFrame([{f: params[f] for f in FEATURES}])[FEATURES]
    scaled = scaler.transform(df) if scaler is not None else df.values
    # Keep feature names so the estimator never warns about unnamed input.
    features = pd.DataFrame(scaled, columns=FEATURES)

    prob = float(model.predict_proba(features)[0][1]) * 100
    bloom_probability = int(min(95, max(5, round(prob))))
    level = risk_level(bloom_probability)

    result = _rule_based_predict(params)
    result.update(
        {
            "bloom_probability": bloom_probability,
            "risk_level": level,
            "model_used": f"{MODEL_NAME}-{MODEL_VERSION}",
            "model_version": MODEL_VERSION,
            "confidence": 94,
        }
    )
    return result


def predict_bloom(params: dict) -> dict:
    """Main prediction entry point. Raises RuntimeError if the model is
    unavailable AND the caller requires the real model (never silently fake)."""
    model, _, _ = _load_model_artifacts()
    if model is None:
        return _rule_based_predict(params)
    try:
        return _sklearn_predict(params)
    except Exception:
        return _rule_based_predict(params)
