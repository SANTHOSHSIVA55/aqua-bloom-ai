def test_forecast_deterministic(client, admin_headers):
    pond_id = client.get("/ponds/", headers=admin_headers).json()[0]["id"]
    payload = {"pond_id": pond_id, "temperature": 28, "ph": 7.5, "do": 6, "nitrate": 1.5, "phosphate": 0.25, "turbidity": 12, "salinity": 15, "horizon_hours": 72}
    r1 = client.post("/forecast/", headers=admin_headers, json=payload)
    r2 = client.post("/forecast/", headers=admin_headers, json=payload)
    assert r1.status_code == 201
    assert len(r1.json()["data"]) == 73
    # Deterministic: identical inputs produce identical risk curve.
    assert [p["bloom_risk"] for p in r1.json()["data"]] == [p["bloom_risk"] for p in r2.json()["data"]]


def test_forecast_history(client, admin_headers):
    r = client.get("/forecast/history", headers=admin_headers)
    assert r.status_code == 200
    assert len(r.json()) >= 1


def test_simulation(client, admin_headers):
    r = client.post(
        "/simulation/",
        headers=admin_headers,
        json={"temperature": 30, "ph": 8.0, "do": 5.0, "nutrients": 6, "feeding_rate": 5, "aeration": 40, "circulation": 50},
    )
    assert r.status_code == 200
    body = r.json()
    assert 5 <= body["bloom_probability"] <= 95
    assert body["risk_level"] in ("low", "medium", "high", "critical")


def test_whatif_scenarios(client, admin_headers):
    base = {"temperature": 28, "ph": 7.5, "do": 6, "nutrients": 5, "feeding_rate": 5, "aeration": 50, "circulation": 50}
    r = client.post("/simulation/whatif", headers=admin_headers, json={"base": base, "scenario": "heatwave"})
    assert r.status_code == 200
    assert r.json()["scenario_name"] == "heatwave"
    r2 = client.post("/simulation/whatif", headers=admin_headers, json={"base": base, "scenario": "bogus"})
    assert r2.status_code == 422


def test_simulation_input_bounds(client, admin_headers):
    r = client.post(
        "/simulation/",
        headers=admin_headers,
        json={"temperature": 99, "ph": 8.0, "do": 5.0, "nutrients": 6, "feeding_rate": 5, "aeration": 40, "circulation": 50},
    )
    assert r.status_code == 422
