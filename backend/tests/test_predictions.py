def test_prediction_creates_record_and_alerts(client, admin_headers):
    pond_id = client.get("/ponds/", headers=admin_headers).json()[0]["id"]
    r = client.post(
        "/predictions/",
        headers=admin_headers,
        json={"pond_id": pond_id, "temperature": 32.0, "ph": 8.6, "do": 3.0, "nitrate": 4.0, "phosphate": 0.6, "turbidity": 60, "salinity": 16},
    )
    assert r.status_code == 201
    body = r.json()
    assert body["prediction"]["risk_level"] in ("low", "medium", "high", "critical")
    assert body["prediction"]["model_used"] in ("random-forest-v1", "rule-based-fallback")
    assert body["metrics"]["bloom_probability"] >= 0


def test_prediction_history(client, admin_headers):
    pond_id = client.get("/ponds/", headers=admin_headers).json()[0]["id"]
    r = client.get(f"/predictions/?pond_id={pond_id}&limit=5", headers=admin_headers)
    assert r.status_code == 200
    body = r.json()
    assert len(body["predictions"]) == 5
    assert body["total"] > 5


def test_prediction_validation(client, admin_headers):
    pond_id = client.get("/ponds/", headers=admin_headers).json()[0]["id"]
    r = client.post(
        "/predictions/",
        headers=admin_headers,
        json={"pond_id": pond_id, "temperature": 999, "ph": 8.6, "do": 3.0, "nitrate": 4.0, "phosphate": 0.6, "turbidity": 60, "salinity": 16},
    )
    assert r.status_code == 422


def test_prediction_requires_pond_access(client, operator_headers):
    r = client.post(
        "/predictions/",
        headers=operator_headers,
        json={"pond_id": "unknown-pond", "temperature": 29, "ph": 7.5, "do": 6, "nitrate": 1, "phosphate": 0.2, "turbidity": 10, "salinity": 15},
    )
    assert r.status_code == 404
