from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Numeric,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from api.core.database import Base
from api.models.base import UUIDPrimaryKeyMixin


class Pond(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "ponds"
    __table_args__ = (
        CheckConstraint("latitude BETWEEN -90 AND 90", name="ck_ponds_latitude"),
        CheckConstraint("longitude BETWEEN -180 AND 180", name="ck_ponds_longitude"),
        CheckConstraint("area_ha >= 0", name="ck_ponds_area_ha"),
    )

    name: Mapped[str] = mapped_column(String(100), nullable=False)
    location: Mapped[str | None] = mapped_column(String(200), nullable=True)
    latitude: Mapped[Decimal | None] = mapped_column(Numeric(10, 6), nullable=True)
    longitude: Mapped[Decimal | None] = mapped_column(Numeric(10, 6), nullable=True)
    area_ha: Mapped[Decimal | None] = mapped_column(Numeric(6, 2), nullable=True)
    species: Mapped[str | None] = mapped_column(String(100), nullable=True)
    owner_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    dataset_id: Mapped[str | None] = mapped_column(ForeignKey("datasets.id", ondelete="SET NULL"), nullable=True)
    external_id: Mapped[str | None] = mapped_column(String(200), nullable=True)
    data_type: Mapped[str] = mapped_column(String(20), nullable=False, default="demo")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    owner = relationship("User", backref="owned_ponds")
    operators = relationship("PondOperator", back_populates="pond", cascade="all, delete-orphan")
    telemetry = relationship("PondData", back_populates="pond", cascade="all, delete-orphan")
    dataset = relationship("Dataset", back_populates="ponds")


class PondOperator(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "pond_operators"
    __table_args__ = (
        CheckConstraint("role IN ('owner', 'operator')", name="ck_pond_operators_role"),
        UniqueConstraint("pond_id", "user_id", name="uq_pond_operators_pond_user"),
    )

    pond_id: Mapped[str] = mapped_column(ForeignKey("ponds.id", ondelete="CASCADE"), nullable=False)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    role: Mapped[str] = mapped_column(String(20), nullable=False, default="operator")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    pond = relationship("Pond", back_populates="operators")
    user = relationship("User", backref="pond_assignments")
