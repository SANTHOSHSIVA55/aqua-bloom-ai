def test_list_ponds_admin_sees_all(client, admin_headers):
    r = client.get("/ponds/", headers=admin_headers)
    assert r.status_code == 200
    ponds = r.json()
    assert len(ponds) == 3
    assert all("risk_level" in p for p in ponds)
    assert all("latest" in p for p in ponds)


def test_owner_creates_pond(client, owner_headers):
    r = client.post(
        "/ponds/",
        headers=owner_headers,
        json={"name": "Pond Delta", "location": "Tulum", "latitude": 20.21, "longitude": -87.47, "area_ha": 1.5, "species": "Tilapia"},
    )
    assert r.status_code == 201
    body = r.json()
    assert body["name"] == "Pond Delta"
    assert body["owner_id"]
    # Owner can read it back
    r2 = client.get(f"/ponds/{body['id']}", headers=owner_headers)
    assert r2.status_code == 200


def test_operator_cannot_create_pond(client, operator_headers):
    r = client.post(
        "/ponds/",
        headers=operator_headers,
        json={"name": "Hack Pond", "location": "X", "latitude": 10, "longitude": 10, "area_ha": 1, "species": "Shrimp"},
    )
    assert r.status_code == 403


def test_owner_cannot_access_others_pond(client, owner_headers, operator_headers):
    # Operator has no ponds of their own, so any pond id is inaccessible -> 404
    ponds = client.get("/ponds/", headers=operator_headers).json()
    assert ponds == []
    # Grab a pond id owned by the seeded owner (Delta was created above)
    owner_ponds = client.get("/ponds/", headers=owner_headers).json()
    assert len(owner_ponds) >= 3
    # A freshly registered user must not see owner ponds
    r = client.post(
        "/auth/register",
        json={"email": "intruder@example.com", "password": "Passw0rd!x", "full_name": "Intruder", "role": "operator"},
    )
    intruder_token = r.json()["access_token"]
    ih = {"Authorization": f"Bearer {intruder_token}"}
    r2 = client.get(f"/ponds/{owner_ponds[0]['id']}", headers=ih)
    assert r2.status_code == 404


def test_update_pond(client, owner_headers):
    pond_id = client.get("/ponds/", headers=owner_headers).json()[0]["id"]
    r = client.patch(f"/ponds/{pond_id}", headers=owner_headers, json={"name": "Pond Alpha Renamed"})
    assert r.status_code == 200
    assert r.json()["name"] == "Pond Alpha Renamed"


def test_update_pond_rejects_bad_coords(client, owner_headers):
    pond_id = client.get("/ponds/", headers=owner_headers).json()[0]["id"]
    r = client.patch(f"/ponds/{pond_id}", headers=owner_headers, json={"latitude": 999})
    assert r.status_code == 422
