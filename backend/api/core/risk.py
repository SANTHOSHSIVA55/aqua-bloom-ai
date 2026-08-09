"""
Single source of truth for the risk taxonomy used across the database,
backend, API and frontend.

Risk levels: LOW / MEDIUM / HIGH / CRITICAL (stored lowercase).
"""

RISK_LEVELS = ("low", "medium", "high", "critical")

# Probability thresholds
LOW_THRESHOLD = 30
MEDIUM_THRESHOLD = 55
HIGH_THRESHOLD = 75


def risk_level(probability: float) -> str:
    """Map a bloom probability (0-100) to a canonical risk level."""
    if probability < LOW_THRESHOLD:
        return "low"
    if probability < MEDIUM_THRESHOLD:
        return "medium"
    if probability < HIGH_THRESHOLD:
        return "high"
    return "critical"


def risk_color(level: str) -> str:
    return {
        "low": "#ffffff",
        "medium": "#ff8a00",
        "high": "#E50914",
        "critical": "#E50914",
    }.get(level, "#ffffff")
