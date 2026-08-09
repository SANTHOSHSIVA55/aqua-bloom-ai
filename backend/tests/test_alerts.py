def test_list_alerts(client, admin_headers):
    r = client.get("/alerts/", headers=admin_headers)
    assert r.status_code == 200
    body = r.json()
    assert body["total"] > 0
    assert "unread" in body


def test_unread_count(client, admin_headers):
    r = client.get("/alerts/unread-count", headers=admin_headers)
    assert r.status_code == 200
    assert "unread" in r.json()


def test_manual_trigger_creates_alert(client, admin_headers):
    pond_id = client.get("/ponds/", headers=admin_headers).json()[0]["id"]
    r = client.post(
        "/alerts/trigger",
        headers=admin_headers,
        json={"pond_id": pond_id, "bloom_probability": 80, "risk_level": "critical", "temperature": 31, "do": 4.0},
    )
    assert r.status_code == 201
    assert r.json()["created"] >= 2  # bloom + low_do + high_temp


def test_mark_alert_resolved(client, admin_headers):
    pond_id = client.get("/ponds/", headers=admin_headers).json()[0]["id"]
    r = client.get("/alerts/?pond_id=" + pond_id, headers=admin_headers)
    alert_id = r.json()["alerts"][0]["id"]
    r2 = client.patch(f"/alerts/{alert_id}", headers=admin_headers, json={"read": True, "resolved": True})
    assert r2.status_code == 200
    assert r2.json()["read"] is True
    assert r2.json()["resolved"] is True


def test_alert_access_control(client, admin_headers, operator_headers):
    # Operator has no ponds -> alerts should not include pond-specific ones.
    r = client.get("/alerts/", headers=operator_headers)
    assert r.status_code == 200
    for alert in r.json()["alerts"]:
        assert alert["pond_id"] is None
