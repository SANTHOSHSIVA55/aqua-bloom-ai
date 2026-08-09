"""
Digital-twin simulation model. Deterministic formulas (single source of truth
for the backend; the frontend must not re-implement these).
"""
from api.core.risk import risk_level

SIMULATION_MODEL_VERSION = "v1"


def run_simulation(inputs: dict) -> dict:
    temp_f = max(0, (inputs["temperature"] - 24) / 14)
    nutrient_f = inputs["nutrients"] / 10
    feeding_f = inputs["feeding_rate"] / 10
    aeration_m = inputs["aeration"] / 100
    circ_m = inputs["circulation"] / 100

    bloom_prob = int(
        min(
            95,
            max(
                5,
                round(
                    (temp_f * 0.25 + nutrient_f * 0.35 + feeding_f * 0.2)
                    * 100
                    * (1 - aeration_m * 0.4)
                    * (1 - circ_m * 0.2)
                ),
            ),
        )
    )

    oxygen_risk = int(max(5, min(95, round(65 - inputs["aeration"] * 0.4 - inputs["circulation"] * 0.2 + temp_f * 25))))
    survival_prob = int(max(10, min(98, round(92 - bloom_prob * 0.5 - oxygen_risk * 0.3))))
    ecosystem_health = int(max(5, min(100, round((survival_prob + (100 - bloom_prob) + (100 - oxygen_risk)) / 3))))

    return {
        "bloom_probability": bloom_prob,
        "oxygen_depletion_risk": oxygen_risk,
        "fish_survival_probability": survival_prob,
        "ecosystem_health_score": ecosystem_health,
        "risk_level": risk_level(bloom_prob),
    }


SCENARIOS = {
    "baseline": {"temperature": 0, "ph": 0, "do": 0, "nutrients": 0, "feeding_rate": 0, "aeration": 0, "circulation": 0},
    "heatwave": {"temperature": 2, "ph": 0.3, "do": -1.0, "nutrients": 0, "feeding_rate": 0, "aeration": 0, "circulation": 0},
    "reduced_nutrients": {"temperature": 0, "ph": 0, "do": 0.5, "nutrients": -3, "feeding_rate": -2, "aeration": 0, "circulation": 0},
    "high_aeration": {"temperature": 0, "ph": 0, "do": 1.0, "nutrients": 0, "feeding_rate": 0, "aeration": 40, "circulation": 30},
}


def apply_scenario(base: dict, scenario: str) -> dict:
    if scenario not in SCENARIOS:
        scenario = "baseline"
    deltas = SCENARIOS[scenario]
    applied = {
        key: max(0.0, base.get(key, 0.0) + delta)
        for key, delta in deltas.items()
    }
    applied["ph"] = max(5.5, min(9.5, applied["ph"]))
    applied["aeration"] = min(100, applied["aeration"])
    applied["circulation"] = min(100, applied["circulation"])
    applied["temperature"] = min(40, applied["temperature"])
    return applied
