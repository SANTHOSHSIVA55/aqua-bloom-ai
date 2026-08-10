"""
Dataset registry + global analytics, all computed from real PostgreSQL rows.
Never random, never fabricated, never hardcoded KPIs.
"""
from datetime import datetime
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from api.models.dataset import (
    DATASET_STATUS_VERIFIED,
    DataSource,
    Dataset,
    EnvironmentalObservation,
    FishObservation,
    Location,
    TelemetryObservation,
)
from api.schemas.dataset import (
    CategorySummary,
    CountrySummary,
    DatasetCounts,
    DatasetDetailOut,
    DatasetListOut,
    DatasetSummaryOut,
    MapLocationOut,
    ParameterStat,
)

CATEGORY_LABELS = {
    "POND_WATER": "Pond water quality",
    "ENVIRONMENTAL": "Environmental (air quality)",
    "AQUAPONIC": "Aquaponic pond water",
}

_QUALITY = ["VALID", "SUSPECT", "MISSING", "OUTLIER"]


def _obs_counts(db: Session, dataset_id: str) -> DatasetCounts:
    t = db.scalar(
        select(func.count(TelemetryObservation.id)).where(
            TelemetryObservation.dataset_id == dataset_id
        )
    ) or 0
    f = db.scalar(
        select(func.count(FishObservation.id)).where(FishObservation.dataset_id == dataset_id)
    ) or 0
    e = db.scalar(
        select(func.count(EnvironmentalObservation.id)).where(
            EnvironmentalObservation.dataset_id == dataset_id
        )
    ) or 0
    locs = db.scalar(
        select(func.count(Location.id)).where(Location.dataset_id == dataset_id)
    ) or 0
    from api.models.pond import Pond

    ponds = db.scalar(
        select(func.count(Pond.id)).where(Pond.dataset_id == dataset_id)
    ) or 0
    return DatasetCounts(
        telemetry=t, fish=f, environmental=e, locations=locs, ponds=ponds, total=t + f + e
    )


def _to_summary(db: Session, ds: Dataset) -> DatasetSummaryOut:
    return DatasetSummaryOut(
        id=ds.id,
        slug=ds.slug,
        name=ds.name,
        original_name=ds.original_name,
        data_source=ds.data_source,
        doi=ds.doi,
        version=ds.version,
        license=ds.license,
        license_url=ds.license_url,
        country_code=ds.country_code,
        country_name=ds.country_name,
        region=ds.region,
        description=ds.description,
        data_category=ds.data_category,
        verification_status=ds.verification_status,
        verified_by=ds.verified_by,
        verified_at=ds.verified_at,
        source_url=ds.source_url,
        collection_start=ds.collection_start,
        collection_end=ds.collection_end,
        published_date=ds.published_date,
        row_count=ds.row_count,
        parameter_names=ds.parameter_names,
        species=ds.species,
        authors=ds.authors,
        institution=ds.institution,
        counts=_obs_counts(db, ds.id),
    )


def list_datasets(db: Session) -> DatasetListOut:
    rows = db.scalars(
        select(Dataset)
        .options(joinedload(Dataset.data_source))
        .where(Dataset.verification_status == DATASET_STATUS_VERIFIED)
        .order_by(Dataset.country_name, Dataset.name)
    ).unique().all()
    return DatasetListOut(
        datasets=[_to_summary(db, ds) for ds in rows], total=len(rows)
    )


def get_dataset(db: Session, dataset_id: str) -> DatasetDetailOut | None:
    ds = db.scalar(
        select(Dataset)
        .options(joinedload(Dataset.data_source))
        .where(
            Dataset.id == dataset_id,
            Dataset.verification_status == DATASET_STATUS_VERIFIED,
        )
    )
    if ds is None:
        return None
    summary = _to_summary(db, ds)

    # observation period from the union of timestamped observations.
    ts = db.scalar(
        select(func.min(TelemetryObservation.observed_at)).where(
            TelemetryObservation.dataset_id == ds.id
        )
    )
    te = db.scalar(
        select(func.max(TelemetryObservation.observed_at)).where(
            TelemetryObservation.dataset_id == ds.id
        )
    )
    fs = db.scalar(
        select(func.min(FishObservation.observed_at)).where(FishObservation.dataset_id == ds.id)
    )
    fe = db.scalar(
        select(func.max(FishObservation.observed_at)).where(FishObservation.dataset_id == ds.id)
    )
    es = db.scalar(
        select(func.min(EnvironmentalObservation.observed_at)).where(
            EnvironmentalObservation.dataset_id == ds.id
        )
    )
    ee = db.scalar(
        select(func.max(EnvironmentalObservation.observed_at)).where(
            EnvironmentalObservation.dataset_id == ds.id
        )
    )
    starts = [x for x in (ts, fs, es) if x is not None]
    ends = [x for x in (te, fe, ee) if x is not None]
    period = (
        {
            "start": min(starts).isoformat() if starts else None,
            "end": max(ends).isoformat() if ends else None,
        }
        if starts or ends
        else None
    )

    quality = {}
    for model in (TelemetryObservation, FishObservation, EnvironmentalObservation):
        rows = db.execute(
            select(model.quality_status, func.count(model.id))
            .where(model.dataset_id == ds.id)
            .group_by(model.quality_status)
        ).all()
        for q, n in rows:
            quality[q] = quality.get(q, 0) + n
    for q in _QUALITY:
        quality.setdefault(q, 0)

    # Parameter stats from telemetry + environmental (normalized values).
    stats = []
    for model in (TelemetryObservation, EnvironmentalObservation):
        rows = db.execute(
            select(
                model.parameter,
                model.normalized_unit,
                func.count(model.id),
                func.min(model.normalized_value),
                func.max(model.normalized_value),
                func.avg(model.normalized_value),
            )
            .where(
                model.dataset_id == ds.id,
                model.normalized_value.isnot(None),
            )
            .group_by(model.parameter, model.normalized_unit)
            .order_by(model.parameter)
        ).all()
        for param, unit, n, lo, hi, avg in rows:
            stats.append(
                ParameterStat(
                    parameter=param,
                    unit=unit or "",
                    observations=int(n),
                    min=float(lo) if lo is not None else None,
                    max=float(hi) if hi is not None else None,
                    mean=round(float(avg), 4) if avg is not None else None,
                )
            )

    species_rows = db.execute(
        select(FishObservation.species, func.count(FishObservation.id))
        .where(FishObservation.dataset_id == ds.id, FishObservation.species.isnot(None))
        .group_by(FishObservation.species)
        .order_by(func.count(FishObservation.id).desc())
        .limit(25)
    ).all()
    fish_species = [{"species": s, "observations": n} for s, n in species_rows]

    return DatasetDetailOut(
        **summary.model_dump(),
        methodology=ds.methodology,
        file_urls=ds.file_urls,
        raw_files=ds.raw_files,
        created_at=ds.created_at,
        observation_period=period,
        quality=quality,
        parameter_stats=stats,
        fish_species=fish_species or None,
    )


def map_locations(db: Session) -> list[MapLocationOut]:
    """Locations with real coordinates only — no invented GPS, no NULLs."""
    rows = db.execute(
        select(Location, Dataset)
        .join(Dataset, Location.dataset_id == Dataset.id)
        .where(
            Dataset.verification_status == DATASET_STATUS_VERIFIED,
            Location.latitude.isnot(None),
            Location.longitude.isnot(None),
        )
    ).all()
    out = []
    for loc, ds in rows:
        lat = Decimal(loc.latitude)
        lng = Decimal(loc.longitude)
        if lat == 0 or lng == 0:
            continue
        out.append(
            MapLocationOut(
                id=loc.id,
                name=loc.name,
                dataset_id=ds.id,
                dataset_slug=ds.slug,
                dataset_name=ds.name,
                country_code=loc.country_code or ds.country_code,
                country_name=ds.country_name,
                region=loc.region,
                location_type=loc.location_type,
                latitude=lat,
                longitude=lng,
                area_ha=loc.area_ha,
            )
        )
    return out


def global_analytics(db: Session) -> dict:
    total_telemetry = db.scalar(select(func.count(TelemetryObservation.id))) or 0
    total_fish = db.scalar(select(func.count(FishObservation.id))) or 0
    total_env = db.scalar(select(func.count(EnvironmentalObservation.id))) or 0
    total_datasets = db.scalar(
        select(func.count(Dataset.id)).where(
            Dataset.verification_status == DATASET_STATUS_VERIFIED
        )
    ) or 0
    total_locations = db.scalar(select(func.count(Location.id))) or 0

    from api.models.pond import Pond

    total_ponds = db.scalar(
        select(func.count(Pond.id)).where(Pond.data_type == "public_research")
    ) or 0

    starts = [
        x
        for x in (
            db.scalar(select(func.min(TelemetryObservation.observed_at))),
            db.scalar(select(func.min(FishObservation.observed_at))),
            db.scalar(select(func.min(EnvironmentalObservation.observed_at))),
        )
        if x is not None
    ]
    ends = [
        x
        for x in (
            db.scalar(select(func.max(TelemetryObservation.observed_at))),
            db.scalar(select(func.max(FishObservation.observed_at))),
            db.scalar(select(func.max(EnvironmentalObservation.observed_at))),
        )
        if x is not None
    ]
    period = (
        {"start": min(starts).isoformat(), "end": max(ends).isoformat()}
        if starts and ends
        else None
    )

    country_rows = db.execute(
        select(Dataset.id, Dataset.country_code, Dataset.country_name, Dataset.data_category)
        .where(Dataset.verification_status == DATASET_STATUS_VERIFIED)
        .order_by(Dataset.country_name)
    ).all()
    per_country: dict[tuple, dict] = {}
    per_category: dict[str, dict] = {}
    for ds_id, code, name, cat in country_rows:
        counts = _obs_counts(db, ds_id)
        key = (code, name)
        agg = per_country.setdefault(
            key,
            {
                "datasets": 0,
                "locations": 0,
                "telemetry": 0,
                "fish": 0,
                "environmental": 0,
            },
        )
        agg["datasets"] += 1
        agg["locations"] += counts.locations
        agg["telemetry"] += counts.telemetry
        agg["fish"] += counts.fish
        agg["environmental"] += counts.environmental

        cat_agg = per_category.setdefault(
            cat,
            {"category": cat, "datasets": 0, "locations": 0, "observations": 0},
        )
        cat_agg["datasets"] += 1
        cat_agg["locations"] += counts.locations
        cat_agg["observations"] += counts.total

    by_country = [
        CountrySummary(
            country_code=code,
            country_name=name,
            datasets=a["datasets"],
            locations=a["locations"],
            telemetry=a["telemetry"],
            fish=a["fish"],
            environmental=a["environmental"],
        )
        for (code, name), a in sorted(per_country.items(), key=lambda kv: kv[0][1])
    ]

    by_category = [
        CategorySummary(**cat_agg)
        for cat_agg in sorted(per_category.values(), key=lambda x: x["category"])
    ]

    species_rows = db.execute(
        select(FishObservation.species, func.count(FishObservation.id))
        .where(FishObservation.species.isnot(None))
        .group_by(FishObservation.species)
        .order_by(func.count(FishObservation.id).desc())
        .limit(15)
    ).all()
    top_species = [{"species": s, "observations": n} for s, n in species_rows]

    return {
        "total_datasets": total_datasets,
        "total_locations": total_locations,
        "total_ponds": total_ponds,
        "total_observations": total_telemetry + total_fish + total_env,
        "telemetry": total_telemetry,
        "fish": total_fish,
        "environmental": total_env,
        "observation_period": period,
        "by_country": [c.model_dump() for c in by_country],
        "by_category": [c.model_dump() for c in by_category],
        "top_species": top_species,
    }
