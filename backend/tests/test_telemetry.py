def test_log_sensor_reading(client, admin_headers):
    pond_id = client.get("/ponds/", headers=admin_headers).json()[0]["id"]
    r = client.post(
        "/sensor-data/",
        headers=admin_headers,
        json={"pond_id": pond_id, "temperature": 28.5, "ph": 7.8, "do": 6.1, "nitrate": 1.5, "phosphate": 0.25, "turbidity": 12, "salinity": 15, "timestamp": "2026-02-01T08:00:00Z"},
    )
    assert r.status_code == 201
    assert r.json()["status"] == "logged"


def test_sensor_ingestion_idempotent(client, admin_headers):
    pond_id = client.get("/ponds/", headers=admin_headers).json()[0]["id"]
    payload = {"pond_id": pond_id, "temperature": 28.5, "ph": 7.8, "do": 6.1, "nitrate": 1.5, "phosphate": 0.25, "turbidity": 12, "salinity": 15, "timestamp": "2026-02-01T08:00:00Z"}
    r1 = client.post("/sensor-data/", headers=admin_headers, json=payload)
    r2 = client.post("/sensor-data/", headers=admin_headers, json=payload)
    assert r2.json()["id"] == r1.json()["id"]


def test_sensor_batch(client, admin_headers):
    pond_id = client.get("/ponds/", headers=admin_headers).json()[0]["id"]
    readings = [
        {"pond_id": pond_id, "temperature": 28.5, "ph": 7.8, "do": 6.1, "nitrate": 1.5, "phosphate": 0.25, "turbidity": 12, "salinity": 15, "timestamp": "2026-02-02T08:00:00Z"},
        {"pond_id": pond_id, "temperature": 29.0, "ph": 7.9, "do": 6.0, "nitrate": 1.6, "phosphate": 0.26, "turbidity": 13, "salinity": 15, "timestamp": "2026-02-02T09:00:00Z"},
    ]
    r = client.post("/sensor-data/batch", headers=admin_headers, json={"readings": readings})
    assert r.status_code == 201
    assert r.json()["logged"] == 2


def test_sensor_validation(client, admin_headers):
    pond_id = client.get("/ponds/", headers=admin_headers).json()[0]["id"]
    r = client.post(
        "/sensor-data/",
        headers=admin_headers,
        json={"pond_id": pond_id, "temperature": 999, "ph": 7.8, "do": 6.1, "nitrate": 1.5, "phosphate": 0.25, "turbidity": 12, "salinity": 15},
    )
    assert r.status_code == 422


def test_stream_paginated(client, admin_headers):
    pond_id = client.get("/ponds/", headers=admin_headers).json()[0]["id"]
    r = client.get(f"/sensor-data/stream?pond_id={pond_id}&limit=10", headers=admin_headers)
    assert r.status_code == 200
    body = r.json()
    assert len(body["readings"]) <= 10
    assert body["total"] > 0


def test_latest_missing_pond(client, admin_headers):
    r = client.get("/sensor-data/latest?pond_id=does-not-exist", headers=admin_headers)
    assert r.status_code == 404
