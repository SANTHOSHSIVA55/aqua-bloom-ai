import time


def test_register_operator(client):
    email = f"reg{int(time.time() * 1000)}@example.com"
    r = client.post(
        "/auth/register",
        json={"email": email, "password": "Passw0rd!x", "full_name": "New Operator", "role": "operator"},
    )
    assert r.status_code == 201
    assert r.json()["user"]["email"] == email
    assert r.json()["user"]["role"] == "operator"
    assert "access_token" in r.json()
    assert "refresh_token" in r.json()


def test_register_rejects_admin_role(client):
    r = client.post(
        "/auth/register",
        json={"email": "hacker@example.com", "password": "Passw0rd!x", "full_name": "Bad", "role": "admin"},
    )
    assert r.status_code == 400


def test_register_duplicate_email(client):
    r = client.post(
        "/auth/register",
        json={"email": "admin@aquabloom.ai", "password": "Passw0rd!x", "full_name": "Dup", "role": "operator"},
    )
    assert r.status_code == 409


def test_login_bad_password(client):
    r = client.post("/auth/login", json={"email": "admin@aquabloom.ai", "password": "wrong-password"})
    assert r.status_code == 401


def test_login_then_me(client):
    r = client.post("/auth/login", json={"email": "admin@aquabloom.ai", "password": "Admin!1234"})
    token = r.json()["access_token"]
    me = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["role"] == "admin"


def test_refresh_rotation(client):
    r = client.post("/auth/login", json={"email": "admin@aquabloom.ai", "password": "Admin!1234"})
    first_refresh = r.json()["refresh_token"]
    r1 = client.post("/auth/refresh", json={"refresh_token": first_refresh})
    assert r1.status_code == 200
    second_refresh = r1.json()["refresh_token"]
    # Old token must be revoked after rotation.
    r2 = client.post("/auth/refresh", json={"refresh_token": first_refresh})
    assert r2.status_code == 401
    # New token still works.
    r3 = client.post("/auth/refresh", json={"refresh_token": second_refresh})
    assert r3.status_code == 200


def test_logout_revokes_refresh(client):
    r = client.post("/auth/login", json={"email": "admin@aquabloom.ai", "password": "Admin!1234"})
    refresh_token = r.json()["refresh_token"]
    r2 = client.post("/auth/logout", json={"refresh_token": refresh_token})
    assert r2.status_code == 204
    r3 = client.post("/auth/refresh", json={"refresh_token": refresh_token})
    assert r3.status_code == 401


def test_protected_route_requires_token(client):
    r = client.get("/ponds/")
    assert r.status_code == 401
