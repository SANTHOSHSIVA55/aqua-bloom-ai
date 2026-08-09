def test_kpis(client, admin_headers):
    r = client.get("/analytics/kpis", headers=admin_headers)
    assert r.status_code == 200
    body = r.json()
    assert body["total_ponds"] == 3
    assert body["total_predictions"] > 0
    assert body["monitored_ponds"] == 3


def test_monthly(client, admin_headers):
    r = client.get("/analytics/monthly?months=12", headers=admin_headers)
    assert r.status_code == 200
    body = r.json()
    assert len(body) == 12
    assert all("avg_bloom_risk" in row for row in body)


def test_seasonal(client, admin_headers):
    r = client.get("/analytics/seasonal", headers=admin_headers)
    assert r.status_code == 200
    assert len(r.json()) == 4
    assert {row["season"] for row in r.json()} == {"Spring", "Monsoon", "Summer", "Winter"}


def test_correlations(client, admin_headers):
    r = client.get("/analytics/correlations", headers=admin_headers)
    assert r.status_code == 200
    assert isinstance(r.json(), list)


def test_recent_alerts(client, admin_headers):
    r = client.get("/analytics/recent-alerts", headers=admin_headers)
    assert r.status_code == 200
    assert isinstance(r.json(), list)
