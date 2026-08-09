from decimal import Decimal
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from api.core.database import get_db
from api.core.deps import ensure_pond_accessible, get_current_user
from api.models.prediction import SimulationResult
from api.models.user import User
from api.schemas.simulation import SimulationInput, SimulationOut, WhatIfRequest
from api.services import simulation_service

router = APIRouter(prefix="/simulation", tags=["Simulation"])


def _persist(db: Session, user: User, pond_id: str | None, scenario_name: str | None, inputs: dict, result: dict) -> SimulationResult:
    sim = SimulationResult(
        pond_id=pond_id,
        user_id=user.id,
        input_parameters=inputs,
        bloom_probability=Decimal(result["bloom_probability"]),
        oxygen_depletion_risk=Decimal(result["oxygen_depletion_risk"]),
        fish_survival_probability=Decimal(result["fish_survival_probability"]),
        ecosystem_health_score=Decimal(result["ecosystem_health_score"]),
        risk_level=result["risk_level"],
        scenario_name=scenario_name,
        created_at=datetime.now(timezone.utc),
    )
    db.add(sim)
    db.commit()
    db.refresh(sim)
    return sim


def _to_out(sim: SimulationResult, inputs: dict) -> SimulationOut:
    return SimulationOut(
        id=sim.id,
        pond_id=sim.pond_id,
        scenario_name=sim.scenario_name,
        inputs=inputs,
        bloom_probability=sim.bloom_probability,
        oxygen_depletion_risk=sim.oxygen_depletion_risk,
        fish_survival_probability=sim.fish_survival_probability,
        ecosystem_health_score=sim.ecosystem_health_score,
        risk_level=sim.risk_level,
    )


@router.post("/", response_model=SimulationOut)
def run_simulation(
    body: SimulationInput,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    result = simulation_service.run_simulation(body.model_dump())
    inputs = body.model_dump()
    sim = _persist(db, user, None, None, inputs, result)
    return _to_out(sim, inputs)


@router.post("/whatif", response_model=SimulationOut)
def run_whatif(
    body: WhatIfRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    applied = simulation_service.apply_scenario(body.base.model_dump(), body.scenario)
    result = simulation_service.run_simulation(applied)
    sim = _persist(db, user, None, body.scenario, body.base.model_dump(), result)
    return _to_out(sim, applied)
