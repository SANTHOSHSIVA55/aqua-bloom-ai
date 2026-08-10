from datetime import datetime
from decimal import Decimal

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, JSON, Numeric, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from api.core.database import Base
from api.models.base import UUIDPrimaryKeyMixin
from api.core.risk import RISK_LEVELS


class Prediction(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "predictions"
    __table_args__ = (
        CheckConstraint("bloom_probability >= 0 AND bloom_probability <= 100", name="ck_predictions_prob"),
        CheckConstraint(f"risk_level IN {RISK_LEVELS}", name="ck_predictions_risk_level"),
    )

    pond_id: Mapped[str | None] = mapped_column(ForeignKey("ponds.id", ondelete="CASCADE"), nullable=True)
    pond_data_id: Mapped[str | None] = mapped_column(
        ForeignKey("pond_data.id", ondelete="SET NULL"), nullable=True, index=True
    )
    dataset_id: Mapped[str | None] = mapped_column(ForeignKey("datasets.id", ondelete="SET NULL"), nullable=True)
    telemetry_observation_id: Mapped[str | None] = mapped_column(
        ForeignKey("telemetry_observations.id", ondelete="SET NULL"), nullable=True, index=True
    )
    input_features: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    bloom_probability: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    risk_level: Mapped[str] = mapped_column(String(10), nullable=False)
    growth_rate: Mapped[Decimal | None] = mapped_column(Numeric(5, 3), nullable=True)
    dominant_factor: Mapped[str | None] = mapped_column(String(200), nullable=True)
    confidence: Mapped[Decimal | None] = mapped_column(Numeric(5, 2), nullable=True)
    model_used: Mapped[str] = mapped_column(String(50), nullable=False, default="random-forest-v1")
    model_version: Mapped[str] = mapped_column(String(50), nullable=False, default="v1")
    recommendations: Mapped[list | None] = mapped_column(JSON, nullable=True)
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    pond = relationship("Pond")
    pond_data = relationship("PondData")
    dataset = relationship("Dataset")


class Forecast(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "forecasts"

    pond_id: Mapped[str | None] = mapped_column(ForeignKey("ponds.id", ondelete="SET NULL"), nullable=True)
    dataset_id: Mapped[str | None] = mapped_column(ForeignKey("datasets.id", ondelete="SET NULL"), nullable=True)
    generated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    horizon_hours: Mapped[int] = mapped_column(nullable=False)
    model_used: Mapped[str] = mapped_column(String(50), nullable=False, default="deterministic-v1")
    model_version: Mapped[str] = mapped_column(String(50), nullable=False, default="v1")
    data: Mapped[list] = mapped_column(JSON, nullable=False)
    summary: Mapped[dict | None] = mapped_column(JSON, nullable=True)


class SimulationResult(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "simulation_results"

    pond_id: Mapped[str | None] = mapped_column(ForeignKey("ponds.id", ondelete="SET NULL"), nullable=True)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    input_parameters: Mapped[dict] = mapped_column(JSON, nullable=False)
    bloom_probability: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    oxygen_depletion_risk: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    fish_survival_probability: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    ecosystem_health_score: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    risk_level: Mapped[str] = mapped_column(String(10), nullable=False)
    scenario_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    pond = relationship("Pond")
