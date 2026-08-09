from pydantic import BaseModel, Field


class SimulationInput(BaseModel):
    temperature: float = Field(default=27.0, ge=15, le=40)
    ph: float = Field(default=7.5, ge=5.5, le=9.5)
    do: float = Field(default=6.0, ge=0, le=15)
    nutrients: float = Field(default=5.0, ge=0, le=10)
    feeding_rate: float = Field(default=5.0, ge=0, le=10)
    aeration: float = Field(default=50.0, ge=0, le=100)
    circulation: float = Field(default=50.0, ge=0, le=100)


class WhatIfRequest(BaseModel):
    base: SimulationInput
    scenario: str = Field(pattern="heatwave|reduced_nutrients|high_aeration|baseline")


class SimulationOut(BaseModel):
    id: str | None = None
    pond_id: str | None = None
    scenario_name: str | None = None
    inputs: dict
    bloom_probability: int
    oxygen_depletion_risk: int
    fish_survival_probability: int
    ecosystem_health_score: int
    risk_level: str
