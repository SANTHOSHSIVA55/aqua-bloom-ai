from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Numeric,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from api.core.database import Base
from api.models.base import UUIDPrimaryKeyMixin


class PondData(Base, UUIDPrimaryKeyMixin):
    """Single telemetry reading from a pond sensor array."""

    __tablename__ = "pond_data"
    __table_args__ = (
        CheckConstraint("temperature >= -5 AND temperature <= 50", name="ck_pond_data_temperature"),
        CheckConstraint("ph >= 0 AND ph <= 14", name="ck_pond_data_ph"),
        CheckConstraint('"do" >= 0 AND "do" <= 30', name="ck_pond_data_do"),
        CheckConstraint("nitrate >= 0 AND nitrate <= 100", name="ck_pond_data_nitrate"),
        CheckConstraint("phosphate >= 0 AND phosphate <= 10", name="ck_pond_data_phosphate"),
        CheckConstraint("turbidity >= 0 AND turbidity <= 1000", name="ck_pond_data_turbidity"),
        CheckConstraint("salinity >= 0 AND salinity <= 100", name="ck_pond_data_salinity"),
        UniqueConstraint("pond_id", "timestamp", name="uq_pond_data_pond_timestamp"),
        Index("idx_pond_data_pond_timestamp", "pond_id", "timestamp"),
    )

    pond_id: Mapped[str] = mapped_column(ForeignKey("ponds.id", ondelete="CASCADE"), nullable=False)
    temperature: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    ph: Mapped[Decimal] = mapped_column(Numeric(4, 2), nullable=False)
    do: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    nitrate: Mapped[Decimal] = mapped_column(Numeric(6, 3), nullable=False)
    phosphate: Mapped[Decimal] = mapped_column(Numeric(6, 4), nullable=False)
    turbidity: Mapped[Decimal] = mapped_column(Numeric(7, 2), nullable=False)
    salinity: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    source: Mapped[str] = mapped_column(String(20), nullable=False, default="sensor")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    pond = relationship("Pond", back_populates="telemetry")
