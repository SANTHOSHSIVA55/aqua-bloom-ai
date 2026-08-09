import os
import sys
import tempfile

# Must be set before importing the app.
os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.mkdtemp()}/test.db"
os.environ["SEED_DEMO_DATA"] = "true"
os.environ["RATE_LIMIT_DEFAULT"] = "1000/minute"
os.environ["RATE_LIMIT_AUTH"] = "1000/minute"
os.environ["RATE_LIMIT_PREDICT"] = "1000/minute"
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from fastapi.testclient import TestClient

import main


@pytest.fixture(scope="session")
def client():
    with TestClient(main.app) as c:
        yield c


@pytest.fixture()
def admin_headers(client):
    r = client.post("/auth/login", json={"email": "admin@aquabloom.ai", "password": "Admin!1234"})
    assert r.status_code == 200
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


@pytest.fixture()
def owner_headers(client):
    r = client.post("/auth/login", json={"email": "owner@aquabloom.ai", "password": "Owner!1234"})
    assert r.status_code == 200
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


@pytest.fixture()
def operator_headers(client):
    r = client.post("/auth/login", json={"email": "operator@aquabloom.ai", "password": "Operator!1234"})
    assert r.status_code == 200
    return {"Authorization": f"Bearer {r.json()['access_token']}"}
