"""Shared dataset validation and normalization helpers for the importers.

All values keep their ORIGINAL value/unit from the source dataset for
provenance, and additionally carry a NORMALIZED value/unit so analytics can
compare across datasets. Nothing is ever fabricated, deleted or backdated.
"""
from datetime import datetime
from decimal import Decimal, InvalidOperation

from api.models.dataset import (
    QUALITY_MISSING,
    QUALITY_OUTLIER,
    QUALITY_SUSPECT,
    QUALITY_VALID,
)

# parameter -> normalized unit
NORMALIZED_UNITS = {
    "ph": "",
    "temperature": "C",
    "dissolved_oxygen": "mg/L",
    "turbidity": "NTU",
    "tds": "mg/L",
    "salinity": "ppt",
    "alkalinity": "mg/L",
    "hardness": "mg/L",
    "ammonia": "mg/L",
    "nitrate": "mg/L",
    "phosphate": "mg/L",
    "air_temperature": "C",
    "humidity": "%",
    "co2": "ppm",
    "voc": "ppb",
    "pm25": "ug/m3",
    "pm10": "ug/m3",
    "aqi_score": "",
    "fish_weight": "g",
    "survival_rate": "%",
    "disease_cases": "cases",
    "oxygenation_interventions": "count",
    "stocking_density": "per_acre",
}

# Plausibility ranges [min, max] per normalized parameter (physical / standard
# aquaculture bounds). Out-of-range values are flagged, never dropped.
PLAUSIBILITY_RANGES = {
    "ph": (0.0, 14.0),
    "temperature": (-5.0, 45.0),
    "dissolved_oxygen": (0.0, 30.0),
    "turbidity": (0.0, 1000.0),
    "tds": (0.0, 100000.0),
    "salinity": (0.0, 100.0),
    "alkalinity": (0.0, 10000.0),
    "hardness": (0.0, 10000.0),
    "ammonia": (0.0, 500.0),
    "nitrate": (0.0, 1000.0),
    "phosphate": (0.0, 100.0),
    "air_temperature": (-40.0, 60.0),
    "humidity": (0.0, 100.0),
    "co2": (0.0, 10000.0),
    "voc": (0.0, 100000.0),
    "pm25": (0.0, 1000.0),
    "pm10": (0.0, 1000.0),
    "aqi_score": (0.0, 500.0),
    "fish_weight": (0.0, 100000.0),
    "survival_rate": (0.0, 100.0),
    "disease_cases": (0.0, 100000.0),
    "oxygenation_interventions": (0.0, 100000.0),
    "stocking_density": (0.0, 100000.0),
}

# unit conversions from original unit -> normalized unit (factor)
# e.g. ppm -> mg/L is 1:1 for TDS; ppm for CO2 stays ppm.
UNIT_FACTORS = {
    "mg/L": {"mg/L": 1.0, "ppm": 1.0},
    "ppm": {"ppm": 1.0, "mg/L": 1.0},
    "ppt": {"ppt": 1.0, "mg/L": 1000.0},
    "C": {"C": 1.0},
    "F": {"C": lambda f: (f - 32) * 5 / 9},  # noqa: E731
    "NTU": {"NTU": 1.0, "JTU": 1.0},
    "cm": {"cm": 1.0, "NTU": None},  # turbidity measured by Secchi depth (cm) cannot convert
    "g": {"g": 1.0, "kg": 1000.0},
    "%": {"%": 1.0},
}


def to_decimal(value) -> Decimal | None:
    """Convert a raw cell to Decimal, returning None if it is missing/invalid."""
    if value is None:
        return None
    if isinstance(value, float) and (value != value):  # NaN
        return None
    try:
        return Decimal(str(value))
    except (InvalidOperation, ValueError):
        return None


def normalize_value(parameter: str, value: Decimal | None, original_unit: str | None) -> tuple[Decimal | None, str | None]:
    """Return (normalized_value, normalized_unit). None if not convertible."""
    if value is None or original_unit is None:
        return None, NORMALIZED_UNITS.get(parameter)
    target = NORMALIZED_UNITS.get(parameter)
    conversions = UNIT_FACTORS.get(original_unit)
    if conversions is None or target is None:
        return value, original_unit
    if target in conversions:
        factor = conversions[target]
        try:
            return (value * factor if isinstance(factor, (int, float)) else factor(value)), target
        except Exception:
            return value, original_unit
    return value, original_unit


def flag_quality(parameter: str, value: Decimal | None) -> str:
    """Flag a value against plausibility bounds; missing stays MISSING."""
    if value is None:
        return QUALITY_MISSING
    rng = PLAUSIBILITY_RANGES.get(parameter)
    if rng is None:
        return QUALITY_VALID
    lo, hi = rng
    try:
        if value < lo or value > hi:
            return QUALITY_OUTLIER
    except Exception:
        return QUALITY_SUSPECT
    return QUALITY_VALID


def normalize_value_flag(parameter: str, value, original_unit: str | None) -> dict:
    """Convenience: produce the metric-pair dict for an observation row."""
    dec = to_decimal(value)
    if dec is None:
        return {
            "original_value": None,
            "original_unit": original_unit,
            "normalized_value": None,
            "normalized_unit": NORMALIZED_UNITS.get(parameter),
            "quality_status": QUALITY_MISSING,
        }
    nv, nu = normalize_value(parameter, dec, original_unit)
    return {
        "original_value": dec,
        "original_unit": original_unit,
        "normalized_value": nv,
        "normalized_unit": nu,
        "quality_status": flag_quality(parameter, nv if nv is not None else dec),
    }


def parse_datetime(value, formats=("mixed",)) -> datetime | None:
    """Parse a datetime from various source formats. Returns None if unparseable."""
    if value is None or (isinstance(value, float) and value != value):
        return None
    if isinstance(value, datetime):
        return value
    if isinstance(value, str):
        s = value.strip()
        if not s:
            return None
        for fmt in formats:
            try:
                return datetime.strptime(s, fmt)
            except ValueError:
                continue
        try:
            return datetime.fromisoformat(s)
        except ValueError:
            return None
    return None


def clampi(v: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, v))
