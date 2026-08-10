from datetime import datetime, timedelta, timezone
from decimal import Decimal

from api.core.database import SessionLocal
from api.models.dataset import DataSource, Dataset, Location, TelemetryObservation
from api.models.pond import Pond

_TS0 = datetime(2023, 1, 1, 6, 0, 0, tzinfo=timezone.utc)


def _as_naive(iso: str) -> datetime:
    """Parse an API timestamp, ignoring tz offset (sqlite stores naive datetimes)."""
    return datetime.fromisoformat(iso).replace(tzinfo=None)


def _seed_research_pond() -> str:
    """Insert a public_research pond with 3 timestamped observations (2 params each)."""
    db = SessionLocal()
    try:
        source = db.query(DataSource).filter(DataSource.name == "Test Source").first()
        if source is None:
            source = DataSource(name="Test Source", kind="repository", url="https://example.org")
            db.add(source)
            db.flush()

        dataset = db.query(Dataset).filter(Dataset.slug == "test-research-dataset").first()
        if dataset is None:
            dataset = Dataset(
                slug="test-research-dataset",
                name="Test Research Dataset",
                data_source_id=source.id,
                country_code="XX",
                country_name="Testland",
                verification_status="VERIFIED",
            )
            db.add(dataset)
            db.flush()

        pond = db.query(Pond).filter(Pond.dataset_id == dataset.id).first()
        if pond is None:
            pond = Pond(
                name="Research Pond One",
                dataset_id=dataset.id,
                external_id="RP1",
                data_type="public_research",
                location="Testland",
            )
            db.add(pond)
            db.flush()

        loc = db.query(Location).filter(Location.dataset_id == dataset.id).first()
        if loc is None:
            loc = Location(dataset_id=dataset.id, name="RP1", original_id="RP1", location_type="POND")
            db.add(loc)
            db.flush()

        if db.query(TelemetryObservation).filter(TelemetryObservation.pond_id == pond.id).count() == 0:
            rows = []
            for i in range(3):
                ts = _TS0 + timedelta(hours=i)
                rows.append(
                    TelemetryObservation(
                        dataset_id=dataset.id, location_id=loc.id, pond_id=pond.id,
                        observed_at=ts, parameter="temperature",
                        original_value=Decimal("27.5"), original_unit="C",
                        normalized_value=Decimal("27.5"), normalized_unit="C",
                        quality_status="VALID",
                    )
                )
                rows.append(
                    TelemetryObservation(
                        dataset_id=dataset.id, location_id=loc.id, pond_id=pond.id,
                        observed_at=ts, parameter="ph",
                        original_value=Decimal("7.4"), original_unit="",
                        normalized_value=Decimal("7.4"), normalized_unit="",
                        quality_status="VALID",
                    )
                )
            db.bulk_save_objects(rows)
            db.commit()

        return pond.id
    finally:
        db.close()


def test_operator_can_read_research_ponds(client, operator_headers):
    _seed_research_pond()
    r = client.get("/ponds/", headers=operator_headers)
    assert r.status_code == 200
    research = [p for p in r.json() if p["data_type"] == "public_research"]
    assert len(research) == 1
    p = research[0]
    assert p["name"] == "Research Pond One"
    assert p["dataset_name"] == "Test Research Dataset"
    assert p["observation_count"] == 6
    assert p["first_observed_at"]
    assert p["last_observed_at"]
    # Historical research ponds never get a fabricated live risk.
    assert p["latest"] is None
    assert p["bloom_probability"] is None
    assert p["risk_level"] is None


def test_research_pond_stream_flattens_observations(client, operator_headers):
    pid = _seed_research_pond()
    r = client.get("/sensor-data/stream", params={"pond_id": pid, "limit": 100}, headers=operator_headers)
    assert r.status_code == 200
    body = r.json()
    assert body["total"] == 3
    assert len(body["readings"]) == 3

    latest_reading = body["readings"][0]
    assert _as_naive(latest_reading["timestamp"]) == (_TS0 + timedelta(hours=2)).replace(tzinfo=None)
    assert latest_reading["temperature"] == 27.5
    assert latest_reading["ph"] == 7.4
    # Parameters absent from the source dataset stay None (never invented).
    assert latest_reading["do"] is None
    assert latest_reading["nitrate"] is None
    assert latest_reading["source"] == "research"

    params = {p["parameter"]: p for p in latest_reading["parameters"]}
    assert params["temperature"]["unit"] == "C"
    assert params["ph"]["quality_status"] == "VALID"


def test_research_pond_stream_paginates(client, operator_headers):
    pid = _seed_research_pond()
    r = client.get("/sensor-data/stream", params={"pond_id": pid, "limit": 2, "offset": 1}, headers=operator_headers)
    assert r.status_code == 200
    body = r.json()
    assert body["total"] == 3
    assert len(body["readings"]) == 2
    assert _as_naive(body["readings"][0]["timestamp"]) == (_TS0 + timedelta(hours=1)).replace(tzinfo=None)


def test_research_pond_latest(client, operator_headers):
    pid = _seed_research_pond()
    r = client.get("/sensor-data/latest", params={"pond_id": pid}, headers=operator_headers)
    assert r.status_code == 200
    body = r.json()
    assert _as_naive(body["timestamp"]) == (_TS0 + timedelta(hours=2)).replace(tzinfo=None)
    assert body["temperature"] == 27.5
    assert body["parameters"]


def test_research_pond_aliases_dissolved_oxygen_to_do(client, operator_headers):
    db = SessionLocal()
    try:
        pond = db.query(Pond).filter(Pond.external_id == "RP1").first()
        dataset = pond.dataset
        # Add a dissolved_oxygen observation (as Colombia/India name it) at the latest timestamp.
        ts = _TS0 + timedelta(hours=2)
        db.add(
            TelemetryObservation(
                dataset_id=dataset.id, pond_id=pond.id,
                observed_at=ts, parameter="dissolved_oxygen",
                original_value=Decimal("6.8"), original_unit="mg/L",
                normalized_value=Decimal("6.8"), normalized_unit="mg/L",
                quality_status="VALID",
            )
        )
        db.commit()
    finally:
        db.close()

    pid = _seed_research_pond()
    r = client.get("/sensor-data/latest", params={"pond_id": pid}, headers=operator_headers)
    assert r.status_code == 200
    body = r.json()
    assert body["do"] == 6.8
    params = {p["parameter"]: p for p in body["parameters"]}
    assert params["do"]["unit"] == "mg/L"
