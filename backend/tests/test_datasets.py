"""Tests for the global dataset registry + analytics endpoints.

These run against the seeded SQLite test DB and additionally insert a small
VERIFIED dataset to verify all numbers are computed from real DB rows.
"""
from datetime import datetime
from uuid import uuid4

from sqlalchemy.orm import Session

from api.core.database import SessionLocal
from api.models.dataset import (
    DATASET_CATEGORY_ENVIRONMENTAL,
    DATASET_STATUS_VERIFIED,
    DataSource,
    Dataset,
    EnvironmentalObservation,
    FishObservation,
    Location,
    TelemetryObservation,
)


def _insert_test_dataset(db: Session) -> Dataset:
    token = str(uuid4())[:8]
    src = DataSource(
        name=f"Test Repository {token}", kind="repository",
        url="https://example.org/test", description="test",
    )
    db.add(src)
    db.flush()
    ds = Dataset(
        slug=f"test-dataset-{token}",
        name="Test Dataset",
        original_name="test.csv",
        data_source_id=src.id,
        country_code="XX",
        country_name="Testland",
        region="Test Region",
        description="Test dataset for registry checks.",
        data_category=DATASET_CATEGORY_ENVIRONMENTAL,
        verification_status=DATASET_STATUS_VERIFIED,
        verified_by="tests",
        row_count=2,
        parameter_names=["temp", "ph"],
    )
    db.add(ds)
    db.flush()
    loc = Location(
        dataset_id=ds.id,
        name=f"Test Pond {token}",
        original_id="p1",
        location_type="POND",
        region="Test Region",
        country_code="XX",
        latitude=10.5,
        longitude=20.5,
        area_ha=0.1,
    )
    db.add(loc)
    db.flush()
    db.add_all([
        TelemetryObservation(
            dataset_id=ds.id, location_id=loc.id, observed_at=datetime(2024, 1, 1, 8, 0),
            parameter="ph", original_value=7.5, original_unit="", normalized_value=7.5,
            normalized_unit="", quality_status="VALID", source_row_id="1",
        ),
        TelemetryObservation(
            dataset_id=ds.id, location_id=loc.id, observed_at=datetime(2024, 1, 1, 9, 0),
            parameter="ph", original_value=8.0, original_unit="", normalized_value=8.0,
            normalized_unit="", quality_status="VALID", source_row_id="2",
        ),
        FishObservation(
            dataset_id=ds.id, location_id=loc.id, observed_at=datetime(2024, 1, 1, 8, 0),
            species="Tilapia", parameter="presence", quality_status="VALID", source_row_id="1",
        ),
        EnvironmentalObservation(
            dataset_id=ds.id, location_id=loc.id, observed_at=datetime(2024, 1, 1, 8, 0),
            parameter="humidity", original_value=60.0, original_unit="%",
            normalized_value=60.0, normalized_unit="%", quality_status="VALID", source_row_id="1",
        ),
    ])
    db.commit()
    return ds


def _cleanup_test_dataset(db: Session, ds_id: str) -> None:
    ds = db.get(Dataset, ds_id)
    if ds is None:
        return
    db.execute(TelemetryObservation.__table__.delete().where(
        TelemetryObservation.dataset_id == ds.id))
    db.execute(FishObservation.__table__.delete().where(
        FishObservation.dataset_id == ds.id))
    db.execute(EnvironmentalObservation.__table__.delete().where(
        EnvironmentalObservation.dataset_id == ds.id))
    db.execute(Location.__table__.delete().where(Location.dataset_id == ds.id))
    src_id = ds.data_source_id
    db.delete(ds)
    db.flush()
    db.execute(DataSource.__table__.delete().where(DataSource.id == src_id))
    db.commit()


import pytest


@pytest.fixture()
def test_dataset():
    db = SessionLocal()
    try:
        ds = _insert_test_dataset(db)
        yield ds, db
    finally:
        _cleanup_test_dataset(db, ds.id)
        db.close()


def test_datasets_list_shows_real_counts(client, test_dataset):
    ds, _db = test_dataset
    r = client.get("/datasets/")
    assert r.status_code == 200
    body = r.json()
    assert body["total"] >= 1
    found = next((d for d in body["datasets"] if d["id"] == ds.id), None)
    assert found is not None
    assert found["counts"]["telemetry"] == 2
    assert found["counts"]["fish"] == 1
    assert found["counts"]["environmental"] == 1
    assert found["counts"]["locations"] == 1
    assert found["counts"]["total"] == 4
    assert found["verification_status"] == "VERIFIED"
    assert found["data_source"]["name"].startswith("Test Repository")


def test_dataset_detail(client, test_dataset):
    ds, _db = test_dataset
    r = client.get(f"/datasets/{ds.id}")
    assert r.status_code == 200
    body = r.json()
    assert body["slug"].startswith("test-dataset")
    assert body["observation_period"]["start"] == "2024-01-01T08:00:00"
    assert body["quality"]["VALID"] == 4
    params = {p["parameter"]: p for p in body["parameter_stats"]}
    assert params["ph"]["observations"] == 2
    assert params["ph"]["min"] == 7.5
    assert params["ph"]["max"] == 8.0
    assert body["fish_species"][0]["species"] == "Tilapia"


def test_dataset_404(client):
    assert client.get("/datasets/does-not-exist").status_code == 404


def test_map_locations_only_real_coords(client, test_dataset):
    ds, _db = test_dataset
    r = client.get("/datasets/map-locations")
    assert r.status_code == 200
    locs = r.json()
    assert any(l["name"].startswith("Test Pond") and float(l["latitude"]) == 10.5 for l in locs)


def test_global_analytics_from_db(client, test_dataset):
    ds, _db = test_dataset
    r = client.get("/datasets/global-analytics")
    assert r.status_code == 200
    body = r.json()
    assert body["total_datasets"] >= 1
    testland = next((c for c in body["by_country"] if c["country_code"] == "XX"), None)
    assert testland is not None
    assert testland["telemetry"] == 2
    assert testland["fish"] == 1
    assert testland["environmental"] == 1
    assert body["total_observations"] >= 4
