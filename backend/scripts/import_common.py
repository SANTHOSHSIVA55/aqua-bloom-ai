"""Shared importer plumbing: DB session, idempotent dataset/location upsert,
and bulk observation loading.

Importers are executed manually (or via CI) against the configured
DATABASE_URL. They are idempotent: running twice updates in place and does
not duplicate observations. Only VERIFIED datasets are imported.
"""
from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from api.core.database import SessionLocal
from api.models.dataset import (
    DATASET_STATUS_VERIFIED,
    DataSource,
    Dataset,
    EnvironmentalObservation,
    FishObservation,
    Location,
    TelemetryObservation,
)
from api.models.pond import Pond


def _coerce_date(value):
    if value is None or isinstance(value, date):
        return value
    return datetime.fromisoformat(str(value)).date()


def get_session() -> Session:
    return SessionLocal()


def upsert_data_source(db: Session, name: str, url: str, kind: str = "repository", description: str | None = None) -> DataSource:
    ds = db.scalar(select(DataSource).where(DataSource.name == name))
    if ds is None:
        ds = DataSource(name=name, kind=kind, url=url, description=description)
        db.add(ds)
        db.flush()
    return ds


def upsert_dataset(
    db: Session,
    *,
    slug: str,
    name: str,
    data_source: DataSource,
    country_code: str,
    country_name: str,
    doi: str | None,
    version: str | None,
    license: str | None,
    license_url: str | None,
    region: str | None,
    description: str | None,
    methodology: str | None,
    collection_start: date | None,
    collection_end: date | None,
    published_date: date | None,
    row_count: int | None,
    parameter_names: list[str],
    species: list[str] | None,
    authors: list[str] | None,
    institution: str | None,
    data_category: str,
    source_url: str | None,
    file_urls: list[str] | None,
    raw_files: list[str],
    original_name: str | None = None,
) -> Dataset:
    ds = db.scalar(select(Dataset).where(Dataset.slug == slug))
    if ds is None:
        ds = Dataset(
            slug=slug,
            name=name,
            original_name=original_name,
            data_source_id=data_source.id,
            country_code=country_code,
            country_name=country_name,
            verification_status=DATASET_STATUS_VERIFIED,
            verified_by="aqua-bloom-importers",
        )
        db.add(ds)
    ds.name = name
    ds.original_name = original_name
    ds.data_source_id = data_source.id
    ds.doi = doi
    ds.version = version
    ds.license = license
    ds.license_url = license_url
    ds.country_code = country_code
    ds.country_name = country_name
    ds.region = region
    ds.description = description
    ds.methodology = methodology
    ds.collection_start = _coerce_date(collection_start)
    ds.collection_end = _coerce_date(collection_end)
    ds.published_date = _coerce_date(published_date)
    ds.row_count = row_count
    ds.parameter_names = parameter_names
    ds.species = species
    ds.authors = authors
    ds.institution = institution
    ds.data_category = data_category
    ds.source_url = source_url
    ds.file_urls = file_urls
    ds.raw_files = raw_files
    ds.verification_status = DATASET_STATUS_VERIFIED
    ds.verified_by = "aqua-bloom-importers"
    db.flush()
    return ds


def upsert_location(
    db: Session,
    dataset: Dataset,
    *,
    name: str,
    original_id: str | None,
    location_type: str,
    region: str | None = None,
    latitude: Decimal | None = None,
    longitude: Decimal | None = None,
    area_ha: Decimal | None = None,
    description: str | None = None,
) -> Location:
    loc = db.scalar(
        select(Location).where(Location.dataset_id == dataset.id, Location.name == name)
    )
    if loc is None:
        loc = Location(
            dataset_id=dataset.id,
            name=name,
            original_id=original_id,
            location_type=location_type,
        )
        db.add(loc)
    loc.original_id = original_id
    loc.location_type = location_type
    loc.region = region
    loc.country_code = dataset.country_code
    loc.latitude = latitude
    loc.longitude = longitude
    loc.area_ha = area_ha
    loc.description = description
    db.flush()
    return loc


def upsert_pond(
    db: Session,
    dataset: Dataset,
    *,
    name: str,
    external_id: str | None,
    location: str | None = None,
    latitude: Decimal | None = None,
    longitude: Decimal | None = None,
    species: str | None = None,
) -> Pond:
    pond = db.scalar(select(Pond).where(Pond.dataset_id == dataset.id, Pond.external_id == external_id))
    if pond is None:
        pond = Pond(
            name=name,
            dataset_id=dataset.id,
            external_id=external_id,
            data_type="public_research",
        )
        db.add(pond)
    pond.location = location
    pond.latitude = latitude
    pond.longitude = longitude
    pond.species = species
    db.flush()
    return pond


def bulk_insert(db: Session, objects: list, chunk: int = 3000, label: str = "rows") -> None:
    """Insert ORM objects via executemany (fast path). Idempotent callers."""
    for start in range(0, len(objects), chunk):
        db.bulk_save_objects(objects[start:start + chunk])
        db.flush()
        print(f"  bulk {label}: {min(start + chunk, len(objects))}/{len(objects)}", flush=True)


def clear_observations(db: Session, dataset: Dataset) -> None:
    """Remove existing observations for this dataset before re-import."""
    db.execute(
        TelemetryObservation.__table__.delete().where(TelemetryObservation.dataset_id == dataset.id)
    )
    db.execute(
        FishObservation.__table__.delete().where(FishObservation.dataset_id == dataset.id)
    )
    db.execute(
        EnvironmentalObservation.__table__.delete().where(EnvironmentalObservation.dataset_id == dataset.id)
    )
    db.flush()
