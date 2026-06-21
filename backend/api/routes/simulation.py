from fastapi import APIRouter
from pydantic import BaseModel
import math

router = APIRouter()


class SimulationInput(BaseModel):
    temperature: float = 27.0
    ph: float = 7.5
    do: float = 6.0
    nutrients: float = 5.0      # composite 0-10
    feeding_rate: float = 5.0   # kg/day 0-10
    aeration: float = 50.0      # % 0-100
    circulation: float = 50.0   # % 0-100


@router.post("/")
def run_simulation(sim: SimulationInput):
    temp_f = max(0, (sim.temperature - 24) / 14)
    nutrient_f = sim.nutrients / 10
    feeding_f = sim.feeding_rate / 10
    aeration_m = sim.aeration / 100
    circ_m = sim.circulation / 100

    bloom_prob = int(min(95, max(5, round(
        (temp_f * 0.25 + nutrient_f * 0.35 + feeding_f * 0.2) * 100
        * (1 - aeration_m * 0.4) * (1 - circ_m * 0.2)
    ))))

    oxygen_risk = int(max(5, min(95, round(
        65 - sim.aeration * 0.4 - sim.circulation * 0.2 + temp_f * 25
    ))))

    survival_prob = int(max(10, min(98, round(
        92 - bloom_prob * 0.5 - oxygen_risk * 0.3
    ))))

    ecosystem_health = int(max(5, min(100, round(
        (survival_prob + (100 - bloom_prob) + (100 - oxygen_risk)) / 3
    ))))

    return {
        "inputs": sim.dict(),
        "bloom_probability": bloom_prob,
        "oxygen_depletion_risk": oxygen_risk,
        "fish_survival_probability": survival_prob,
        "ecosystem_health_score": ecosystem_health,
        "risk_level": "Low" if bloom_prob < 30 else "Medium" if bloom_prob < 65 else "High",
    }


@router.post("/whatif")
def what_if(base: SimulationInput, scenario: str = "heatwave"):
    """Apply a named what-if scenario on top of base parameters."""
    modified = base.dict()
    scenarios = {
        "heatwave": {"temperature": base.temperature + 2},
        "reduced_nutrients": {"nutrients": max(0, base.nutrients - 3), "feeding_rate": max(0, base.feeding_rate - 2)},
        "high_aeration": {"aeration": min(100, base.aeration + 40), "circulation": min(100, base.circulation + 30)},
    }
    modified.update(scenarios.get(scenario, {}))
    return run_simulation(SimulationInput(**modified))
