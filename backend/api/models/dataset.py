from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    JSON,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from api.core.database import Base
from api.models.base import UUIDPrimaryKeyMixin

DATASET_STATUS_VERIFIED = "VERIFIED"
DATASET_STATUS_PENDING = "PENDING"
DATASET_STATUS_REJECTED = "REJECTED"
DATASET_STATUSES = (DATASET_STATUS_VERIFIED, DATASET_STATUS_PENDING, DATASET_STATUS_REJECTED)

DATASET_CATEGORY_POND_WATER = "POND_WATER"
DATASET_CATEGORY_ENVIRONMENTAL = "ENVIRONMENTAL"
DATASET_CATEGORY_AQUAPONIC = "AQUAPONIC"
DATASET_CATEGORIES = (
    DATASET_CATEGORY_POND_WATER,
    DATASET_CATEGORY_ENVIRONMENTAL,
    DATASET_CATEGORY_AQUAPONIC,
)

LOCATION_TYPE_POND = "POND"
LOCATION_TYPE_FARM = "FARM"
LOCATION_TYPE_FACILITY = "FACILITY"
LOCATION_TYPE_REGION = "REGION"
LOCATION_TYPES = (LOCATION_TYPE_POND, LOCATION_TYPE_FARM, LOCATION_TYPE_FACILITY, LOCATION_TYPE_REGION)

QUALITY_VALID = "VALID"
QUALITY_SUSPECT = "SUSPECT"
QUALITY_MISSING = "MISSING"
QUALITY_OUTLIER = "OUTLIER"
QUALITY_STATUSES = (QUALITY_VALID, QUALITY_SUSPECT, QUALITY_MISSING, QUALITY_OUTLIER)


class DataSource(Base, UUIDPrimaryKeyMixin):
    """A repository that published one or more research datasets."""

    __tablename__ = "data_sources"

    name: Mapped[str] = mapped_column(String(100), nullable=False, unique=True)
    kind: Mapped[str] = mapped_column(String(30), nullable=False, default="repository")
    url: Mapped[str] = mapped_column(String(500), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    datasets = relationship("Dataset", back_populates="data_source")


class Dataset(Base, UUIDPrimaryKeyMixin):
    """A verifiable public research dataset registry entry."""

    __tablename__ = "datasets"
    __table_args__ = (
        CheckConstraint(f"verification_status IN {DATASET_STATUSES}", name="ck_datasets_verification_status"),
        CheckConstraint(f"data_category IN {DATASET_CATEGORIES}", name="ck_datasets_data_category"),
        UniqueConstraint("slug", name="uq_datasets_slug"),
    )

    slug: Mapped[str] = mapped_column(String(100), nullable=False)
    name: Mapped[str] = mapped_column(String(300), nullable=False)
    original_name: Mapped[str | None] = mapped_column(String(300), nullable=True)
    data_source_id: Mapped[str] = mapped_column(ForeignKey("data_sources.id", ondelete="RESTRICT"), nullable=False)
    doi: Mapped[str | None] = mapped_column(String(100), nullable=True)
    version: Mapped[str | None] = mapped_column(String(20), nullable=True)
    license: Mapped[str | None] = mapped_column(String(100), nullable=True)
    license_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    country_code: Mapped[str] = mapped_column(String(2), nullable=False)
    country_name: Mapped[str] = mapped_column(String(100), nullable=False)
    region: Mapped[str | None] = mapped_column(String(200), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    methodology: Mapped[str | None] = mapped_column(Text, nullable=True)
    collection_start: Mapped[date | None] = mapped_column(Date, nullable=True)
    collection_end: Mapped[date | None] = mapped_column(Date, nullable=True)
    published_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    row_count: Mapped[int | None] = mapped_column(nullable=True)
    parameter_names: Mapped[list | None] = mapped_column(JSON, nullable=True)
    species: Mapped[list | None] = mapped_column(JSON, nullable=True)
    authors: Mapped[list | None] = mapped_column(JSON, nullable=True)
    institution: Mapped[str | None] = mapped_column(String(300), nullable=True)
    data_category: Mapped[str] = mapped_column(String(30), nullable=False, default=DATASET_CATEGORY_POND_WATER)
    verification_status: Mapped[str] = mapped_column(String(20), nullable=False, default=DATASET_STATUS_PENDING)
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    verified_by: Mapped[str | None] = mapped_column(String(100), nullable=True)
    source_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    file_urls: Mapped[list | None] = mapped_column(JSON, nullable=True)
    raw_files: Mapped[list | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    data_source = relationship("DataSource", back_populates="datasets")
    locations = relationship("Location", back_populates="dataset", cascade="all, delete-orphan")
    ponds = relationship("Pond", back_populates="dataset")
    telemetry = relationship("TelemetryObservation", back_populates="dataset", cascade="all, delete-orphan")
    fish_observations = relationship("FishObservation", back_populates="dataset", cascade="all, delete-orphan")
    environmental_observations = relationship(
        "EnvironmentalObservation", back_populates="dataset", cascade="all, delete-orphan"
    )


class Location(Base, UUIDPrimaryKeyMixin):
    """A physical site (pond, farm, facility) from a research dataset."""

    __tablename__ = "locations"
    __table_args__ = (
        CheckConstraint("latitude BETWEEN -90 AND 90", name="ck_locations_latitude"),
        CheckConstraint("longitude BETWEEN -180 AND 180", name="ck_locations_longitude"),
        CheckConstraint(f"location_type IN {LOCATION_TYPES}", name="ck_locations_location_type"),
        Index("idx_locations_dataset", "dataset_id"),
    )

    dataset_id: Mapped[str] = mapped_column(ForeignKey("datasets.id", ondelete="CASCADE"), nullable=False)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    original_id: Mapped[str | None] = mapped_column(String(200), nullable=True)
    location_type: Mapped[str] = mapped_column(String(30), nullable=False, default=LOCATION_TYPE_POND)
    region: Mapped[str | None] = mapped_column(String(200), nullable=True)
    country_code: Mapped[str | None] = mapped_column(String(2), nullable=True)
    latitude: Mapped[Decimal | None] = mapped_column(Numeric(10, 6), nullable=True)
    longitude: Mapped[Decimal | None] = mapped_column(Numeric(10, 6), nullable=True)
    area_ha: Mapped[Decimal | None] = mapped_column(Numeric(10, 3), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    dataset = relationship("Dataset", back_populates="locations")


class TelemetryObservation(Base, UUIDPrimaryKeyMixin):
    """A single timestamped water-quality reading, stored as a flexible metric pair."""

    __tablename__ = "telemetry_observations"
    __table_args__ = (
        CheckConstraint(f"quality_status IN {QUALITY_STATUSES}", name="ck_telemetry_quality_status"),
        Index("idx_telemetry_dataset_observed", "dataset_id", "observed_at"),
        Index("idx_telemetry_pond_observed", "pond_id", "observed_at"),
        Index("idx_telemetry_dataset_parameter", "dataset_id", "parameter"),
    )

    dataset_id: Mapped[str] = mapped_column(ForeignKey("datasets.id", ondelete="CASCADE"), nullable=False)
    location_id: Mapped[str | None] = mapped_column(ForeignKey("locations.id", ondelete="SET NULL"), nullable=True)
    pond_id: Mapped[str | None] = mapped_column(ForeignKey("ponds.id", ondelete="CASCADE"), nullable=True)
    observed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    parameter: Mapped[str] = mapped_column(String(50), nullable=False)
    original_value: Mapped[Decimal | None] = mapped_column(Numeric(16, 6), nullable=True)
    original_unit: Mapped[str | None] = mapped_column(String(20), nullable=True)
    normalized_value: Mapped[Decimal | None] = mapped_column(Numeric(16, 6), nullable=True)
    normalized_unit: Mapped[str | None] = mapped_column(String(20), nullable=True)
    quality_status: Mapped[str] = mapped_column(String(10), nullable=False, default=QUALITY_VALID)
    source_row_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    dataset = relationship("Dataset", back_populates="telemetry")
    location = relationship("Location")
    pond = relationship("Pond")


class FishObservation(Base, UUIDPrimaryKeyMixin):
    """A fish-related measurement (weight, survival, disease, stocking)."""

    __tablename__ = "fish_observations"
    __table_args__ = (
        CheckConstraint(f"quality_status IN {QUALITY_STATUSES}", name="ck_fish_quality_status"),
        Index("idx_fish_dataset_species", "dataset_id", "species"),
    )

    dataset_id: Mapped[str] = mapped_column(ForeignKey("datasets.id", ondelete="CASCADE"), nullable=False)
    location_id: Mapped[str | None] = mapped_column(ForeignKey("locations.id", ondelete="SET NULL"), nullable=True)
    pond_id: Mapped[str | None] = mapped_column(ForeignKey("ponds.id", ondelete="CASCADE"), nullable=True)
    observed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    species: Mapped[str | None] = mapped_column(String(200), nullable=True)
    parameter: Mapped[str] = mapped_column(String(50), nullable=False)
    original_value: Mapped[Decimal | None] = mapped_column(Numeric(16, 6), nullable=True)
    original_unit: Mapped[str | None] = mapped_column(String(20), nullable=True)
    normalized_value: Mapped[Decimal | None] = mapped_column(Numeric(16, 6), nullable=True)
    normalized_unit: Mapped[str | None] = mapped_column(String(20), nullable=True)
    quality_status: Mapped[str] = mapped_column(String(10), nullable=False, default=QUALITY_VALID)
    source_row_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    dataset = relationship("Dataset", back_populates="fish_observations")
    location = relationship("Location")
    pond = relationship("Pond")


class EnvironmentalObservation(Base, UUIDPrimaryKeyMixin):
    """A timestamped environmental (e.g. air-quality) reading, flexible metric pair."""

    __tablename__ = "environmental_observations"
    __table_args__ = (
        CheckConstraint(f"quality_status IN {QUALITY_STATUSES}", name="ck_environmental_quality_status"),
        Index("idx_environmental_dataset_observed", "dataset_id", "observed_at"),
        Index("idx_environmental_dataset_parameter", "dataset_id", "parameter"),
    )

    dataset_id: Mapped[str] = mapped_column(ForeignKey("datasets.id", ondelete="CASCADE"), nullable=False)
    location_id: Mapped[str | None] = mapped_column(ForeignKey("locations.id", ondelete="SET NULL"), nullable=True)
    observed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    parameter: Mapped[str] = mapped_column(String(50), nullable=False)
    original_value: Mapped[Decimal | None] = mapped_column(Numeric(16, 6), nullable=True)
    original_unit: Mapped[str | None] = mapped_column(String(20), nullable=True)
    normalized_value: Mapped[Decimal | None] = mapped_column(Numeric(16, 6), nullable=True)
    normalized_unit: Mapped[str | None] = mapped_column(String(20), nullable=True)
    quality_status: Mapped[str] = mapped_column(String(10), nullable=False, default=QUALITY_VALID)
    source_row_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    dataset = relationship("Dataset", back_populates="environmental_observations")
    location = relationship("Location")
