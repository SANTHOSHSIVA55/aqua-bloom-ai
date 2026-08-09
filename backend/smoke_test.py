import os
import sys
import tempfile

os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.mkdtemp()}/smoke.db"
os.environ["SEED_DEMO_DATA"] = "true"
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi.testclient import TestClient  # noqa: E402

import main  # noqa: E402

results = []


def check(name, cond, extra=""):
    results.append((name, cond, extra))
    print(("PASS" if cond else "FAIL"), name, extra)


def run(client):
    # Root
    r = client.get("/")
    check("root endpoint", r.status_code == 200)

    # Health
    r = client.get("/health")
    check("health endpoint", r.status_code == 200, str(r.json().get("database")))

    # Auth: seeded admin login
    r = client.post("/auth/login", json={"email": "admin@aquabloom.ai", "password": "Admin!1234"})
    check("admin login", r.status_code == 200, r.text[:200])
    admin_token = r.json()["access_token"]
    refresh_token = r.json()["refresh_token"]
    headers = {"Authorization": f"Bearer {admin_token}"}

    # Me
    r = client.get("/auth/me", headers=headers)
    check("auth/me", r.status_code == 200 and r.json()["role"] == "admin", r.text[:120])

    # Ponds list (seeded)
    r = client.get("/ponds/", headers=headers)
    check("ponds list", r.status_code == 200 and len(r.json()) == 3, str(len(r.json())))
    pond = r.json()[0]
    pond_id = pond["id"]
    check("pond has risk", "risk_level" in pond, str({k: pond.get(k) for k in ("name", "risk_level", "bloom_probability")}))
    check("pond has latest reading", pond.get("latest") is not None, str(pond.get("latest"))[:100])

    # Prediction
    r = client.post("/predictions/", headers=headers, json={"pond_id": pond_id, "temperature": 29.5, "ph": 8.4, "do": 4.5, "nitrate": 3.0, "phosphate": 0.5, "turbidity": 30, "salinity": 16})
    check("prediction", r.status_code == 201, r.text[:200])

    # Sensor log (explicit timestamp enables idempotent dedup)
    payload = {"pond_id": pond_id, "temperature": 29.0, "ph": 8.1, "do": 5.2, "nitrate": 2.1, "phosphate": 0.3, "turbidity": 20, "salinity": 15, "timestamp": "2026-01-15T10:00:00Z"}
    r = client.post("/sensor-data/", headers=headers, json=payload)
    check("sensor log", r.status_code == 201, r.text[:200])

    # Idempotency
    r2 = client.post("/sensor-data/", headers=headers, json=payload)
    check("sensor idempotent", r2.status_code == 201 and r2.json()["id"] == r.json()["id"], r2.text[:200])

    # Forecast
    r = client.post("/forecast/", headers=headers, json={"pond_id": pond_id})
    check("forecast", r.status_code == 201 and len(r.json()["data"]) == 73, r.text[:200])

    # Simulation
    r = client.post("/simulation/", headers=headers, json={"temperature": 30, "ph": 8.0, "do": 5.0, "nutrients": 6, "feeding_rate": 5, "aeration": 40, "circulation": 50})
    check("simulation", r.status_code == 200, r.text[:200])

    # What-if
    r = client.post("/simulation/whatif", headers=headers, json={"base": {"temperature": 28, "ph": 7.5, "do": 6, "nutrients": 5, "feeding_rate": 5, "aeration": 50, "circulation": 50}, "scenario": "heatwave"})
    check("whatif", r.status_code == 200 and r.json()["scenario_name"] == "heatwave", r.text[:200])

    # Alerts
    r = client.get("/alerts/", headers=headers)
    check("alerts list", r.status_code == 200, r.text[:200])
    r = client.get("/alerts/unread-count", headers=headers)
    check("unread count", r.status_code == 200, r.text[:200])

    # Analytics
    r = client.get("/analytics/kpis", headers=headers)
    check("kpis", r.status_code == 200 and r.json()["total_ponds"] == 3, r.text[:200])
    r = client.get("/analytics/monthly", headers=headers)
    check("monthly", r.status_code == 200 and isinstance(r.json(), list), r.text[:100])
    r = client.get("/analytics/seasonal", headers=headers)
    check("seasonal", r.status_code == 200 and len(r.json()) == 4, r.text[:100])
    r = client.get("/analytics/correlations", headers=headers)
    check("correlations", r.status_code == 200, r.text[:100])

    # Refresh + rotate
    r = client.post("/auth/refresh", json={"refresh_token": refresh_token})
    check("refresh", r.status_code == 200, r.text[:100])
    r = client.post("/auth/refresh", json={"refresh_token": refresh_token})
    check("refresh rotated (old revoked)", r.status_code == 401, r.text[:100])

    # Unauthorized
    r = client.get("/ponds/")
    check("no token rejected", r.status_code == 403 or r.status_code == 401, str(r.status_code))

    # Validation
    r = client.post("/predictions/", headers=headers, json={"pond_id": pond_id, "temperature": 999, "ph": 8.4, "do": 4.5, "nitrate": 3.0, "phosphate": 0.5, "turbidity": 30, "salinity": 16})
    check("validation rejects bad input", r.status_code == 422, str(r.status_code))


with TestClient(main.app) as client:
    run(client)

failed = [r for r in results if not r[1]]
print("\n=== %d passed, %d failed ===" % (len(results) - len(failed), len(failed)))
for name, cond, extra in failed:
    print("FAILED:", name, extra)
sys.exit(1 if failed else 0)
