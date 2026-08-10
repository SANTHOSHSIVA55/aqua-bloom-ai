# 🌊 AquaBloom AI

### Intelligent Harmful Algal Bloom Early Warning & Aquaculture Decision Support System

> **AI-Powered Aquaculture Safety**: Predict, simulate, and prevent harmful algal bloom (HAB) events using a trained Random Forest model, digital twins, real-time telemetry, and a Netflix-inspired dark cockpit.

---

## 🔐 Authentication

The app now requires authentication. Every API route (except `/auth/*` and `/health`) is protected by JWT access tokens with refresh-token rotation.

**Seeded demo accounts** (created automatically on first startup with `SEED_DEMO_DATA=true`):

| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@aquabloom.ai` | `Admin!1234` |
| Owner | `owner@aquabloom.ai` | `Owner!1234` |
| Operator | `operator@aquabloom.ai` | `Operator!1234` |

The Login page includes one-click fill buttons for these accounts. Admins can resolve alerts; Owners/Operators get read-mostly access.

---

## 🌐 Live Production Deployments

| Component | Status | Production Link |
| :--- | :---: | :--- |
| **📺 Frontend UI** | ![Vercel Deployment](https://img.shields.io/badge/Vercel-000000?style=flat&logo=vercel&logoColor=white) | 🚀 [aqua-bloom-v2.vercel.app](https://aqua-bloom-v2.vercel.app) |
| **⚙️ Backend API** | ![FastAPI Deployment](https://img.shields.io/badge/FastAPI-009688?style=flat&logo=fastapi&logoColor=white) | ⚡ [aqua-bloom-backend.vercel.app](https://aqua-bloom-backend.vercel.app) |

> Swagger UI is disabled in production (`ENVIRONMENT=production`); run the backend locally or with `ENVIRONMENT=development` to view `/docs`.

---

## 🎨 Design System & User Experience

Premium **Netflix-inspired Dark UI** with glassmorphic cards, a signature crimson (`#E50914`) early-warning accent, and full responsiveness:

- Deep-space/dark-ocean backgrounds (`#141414`) with glowing red alerts and amber warnings.
- Glassmorphism card overlays and backdrop blur for high-priority telemetry.
- Touch-friendly targets (minimum `44px`), fluid `clamp()` typography, custom favicon.
- Route-level lazy loading with Vite manual chunks (`vendor-three`, `vendor-charts`, …).

---

## 🚀 Core Features

1. **🔐 JWT Auth** — register/login with refresh-token rotation, role-based UI, protected routes, automatic session restore.
2. **📊 Real-time Dashboard** — live telemetry (Temp, pH, DO, Nitrates, Phosphates, Turbidity, Salinity), Threat Level gauge, radar of parameter health, recent event stream.
3. **🔮 AI Bloom Prediction** — trained Random Forest (`bloom_model.pkl`) returns bloom probability, risk level, growth rate, dominant factor, confidence, and recommendations with real feature importances.
4. **📈 72-Hour Risk Forecast** — hourly risk trajectory with threshold reference lines (30/55/75), driver trends, and intensity matrix.
5. **🌊 Digital Twin Simulation** — 3D pond visualizer + debounced parameter runs and "what-if" scenarios (heatwave, reduced nutrients, high aeration).
6. **🗺️ Interactive Pond Risk Map** — Leaflet map of real pond coordinates, color-coded by live risk, with per-pond detail panel.
7. **🔔 Smart Alerts** — threshold-based alerts with unread badges, mark-as-read, resolve (role-gated), admin delete.
8. **📉 Historical Analytics** — KPIs, monthly bloom trends, seasonal distribution, nitrate→bloom correlation scatter, recent alert log.
9. **🌍 Global Research Registry** — public `/datasets` explorer + detail pages over **5 verified real-world aquaculture datasets** (Bangladesh, Colombia, Indonesia, India, Morocco) with full provenance (DOI, license, authors, collection period) and honest 🔵 PUBLIC RESEARCH / 🟡 HISTORICAL / 🟢 LIVE SENSOR / 🟣 ENVIRONMENTAL labels. **787,641 observations** across 325 locations and 319 research ponds, every KPI computed live from PostgreSQL — never hardcoded, never fabricated, never relabeled as live.

---

## 📁 Project Structure

```
aqua-bloom-ai/
├── frontend/                   # React 18 + Vite 5 + Tailwind + React Query
│   ├── src/
│   │   ├── api/                # axios client (token refresh), API facade, auth API
│   │   ├── components/
│   │   │   ├── auth/           # ProtectedRoute
│   │   │   ├── charts/         # Recharts templates & RiskGauge SVG
│   │   │   ├── dashboard/      # Navbar, PondSelector
│   │   │   ├── datasets/       # DataSourceBadge, DataModeSelector
│   │   │   └── ui/             # Loading / ErrorState / EmptyState / Toast / ConfirmDialog
│   │   ├── context/            # AuthContext (login/register/logout/session restore)
│   │   ├── hooks/              # React Query hooks + query keys (single source)
│   │   ├── pages/              # Landing, Login, Dashboard, Prediction, Forecast,
│   │   │                       #   Simulation, RiskMap, Analytics, AlertsPage, NotFound,
│   │   │                       #   Datasets, DatasetDetail
│   │   ├── utils/              # risk taxonomy + format helpers
│   │   └── test/               # Vitest setup
│   ├── .env.example            # VITE_API_URL
│   └── vite.config.js          # dev proxy /api -> :8000, manual chunks, vitest config
│
├── backend/                    # FastAPI + SQLAlchemy REST API
│   ├── main.py                 # app factory, routers, CORS
│   ├── data/raw/               # original dataset files (provenance)
│   ├── scripts/                # per-country importers + validate_dataset.py
│   ├── api/
│   │   ├── core/               # config, security (JWT), rate limiting, risk thresholds
│   │   ├── models/             # SQLAlchemy: User, Pond, Telemetry, Prediction, Alert,
│   │   │                       #   Dataset, DataSource, Location, Telemetry/Fish/Environmental
│   │   ├── routes/             # auth, ponds, sensor-data, predictions, forecast,
│   │   │                       #   simulation, alerts, analytics, datasets, health
│   │   ├── schemas/            # Pydantic request/response models (+ dataset registry)
│   │   └── services/           # model, prediction, forecast, simulation, alert,
│   │                           #   telemetry, analytics, dataset, seed
│   └── tests/                  # pytest suite (47 tests)
│
├── ml_model/                   # training scripts + serialized model/scaler
├── database/                   # Postgres schema
└── demo_dataset/               # synthetic telemetry generators for training
```

---

## 🧠 Machine Learning Engine

| Attribute | Specification |
| :--- | :--- |
| **Model Class** | Random Forest Classifier (`scikit-learn`) |
| **Features** | Temperature, pH, DO, Nitrate, Phosphate, Turbidity, Salinity |
| **Output** | Bloom probability (0–100%), Risk Level, Growth Rate, Dominant Factor, Confidence, Recommendations |
| **Risk Thresholds** | Low `<30` · Medium `<55` · High `<75` · Critical `≥75` |
| **Fallback** | Heuristic rule-based scoring when the pickle is unavailable |

`GET /health/` exposes model info and real feature importances, rendered as a bar chart on the Prediction page.

---

## 🌍 Global Real-World Data

AquaBloom doubles as a research/demo platform over **verified public aquaculture datasets**, imported with full provenance and honest labels. Nothing is invented: original dataset names, source URLs, DOIs, licenses, authors, and collection periods are preserved, and historical records are **never** relabeled as live.

**Registry (live on prod):**

| Country | Dataset | Category | Telemetry | Fish | Environmental | Sites |
| :--- | :--- | :--- | ---: | ---: | ---: | ---: |
| 🇧🇩 Bangladesh | Pond Water IoT for Fish Farming (Mendeley `10.17632/hxd382z2fg.2`) | Pond water | 120,840 | 40,280 | — | 5 |
| 🇨🇴 Colombia | AQUAIR water-quality (IoT-ML-CQ) | Pond water | 17,532 | 13,149 | — | 1 |
| 🇮🇩 Indonesia | Aquaponic IoT water quality (2023) | Aquaponic | 354,858 | — | — | 1 |
| 🇲🇦 Morocco | AQUAIR air-quality stations | Environmental | — | — | 166,992 | 1 |
| 🇮🇳 India | Aquaculture research pond water quality | Pond water | 55,745 | 18,245 | — | 317 |

**Totals: 787,641 observations · 325 locations · 319 research ponds · 2021-01-09 → 2026-12-06.**

### Honest Data Rules
- **Never** fabricate ponds, farms, coordinates, timestamps, species, or sensor readings; no `Math.random()` telemetry.
- Sources without published timestamps store `observed_at = NULL` (e.g. Bangladesh) instead of inventing dates.
- Only **VERIFIED** datasets appear in the registry (`verification_status = VERIFIED`).
- The map (`/map`, "Global Research Map") plots **real published coordinates only** — datasets without coordinates are shown as tables, never fake dots.
- KPIs/analytics/counts are computed live from PostgreSQL (`dataset_service`), never hardcoded.
- Badges on every dataset: 🔵 PUBLIC RESEARCH DATA · 🟡 HISTORICAL DATA · 🟢 LIVE SENSOR (only when a real live stream exists — none yet) · 🟣 ENVIRONMENTAL DATA.

### Flexible Observation Model
Instead of one forced schema, datasets land in four flexible tables preserving original + normalized values/units with a quality flag (`VALID / SUSPECT / MISSING / OUTLIER`) — values are never silently deleted:

- `datasets`, `data_sources`, `locations` — registry, provenance, GIS
- `telemetry_observations`, `fish_observations`, `environmental_observations` — flexible metric pairs
- `predictions`, `forecasts`, `alerts` — research-linked entries must reference their source `dataset_id`

### Public Explorer
- **`/datasets`** — country-filtered registry with real counts and badges; a **Data Mode selector** defaults to 🌍 *Global Research Data* and shows an honest "No live sensors connected" notice for 📡 *Live Sensors*.
- **`/datasets/:id`** — metadata, source/DOI/license, parameter statistics, quality distribution, fish species, raw files.
- **`/map`** and **Intelligence** both surface the same live-derived global numbers.

Raw files live in `backend/data/raw/`; per-country importers in `backend/scripts/` are idempotent and reuse a fast `bulk_insert` path for Neon. `backend/scripts/validate_dataset.py` re-checks counts, quality, provenance, and GIS rules against the DB.

---

## 📡 API Reference

Interactive Swagger docs at `/docs` when running locally. All endpoints except `/auth/*`, `/health/`, and `/datasets/*` require `Authorization: Bearer <access_token>` (the dataset registry powers the public research explorer).

| Method | Endpoint | Description |
| :---: | :--- | :--- |
| `POST` | `/auth/register` | Create account → returns `user` + tokens |
| `POST` | `/auth/login` | Log in → returns `user` + tokens |
| `POST` | `/auth/refresh` | Rotate access token with `refresh_token` |
| `GET` | `/auth/me` | Current user |
| `POST` | `/auth/logout` | Revoke refresh token |
| `GET` | `/ponds/` | Ponds with `lat/lng`, latest telemetry, `bloom_probability`, `risk_level` |
| `GET` | `/sensor-data/stream` | Telemetry history (newest-first) |
| `GET` | `/sensor-data/latest` | Latest reading per pond |
| `POST` | `/predictions/` | Run bloom prediction |
| `POST` | `/forecast/` | Hourly risk forecast (`horizon_hours`: 24/48/72) |
| `POST` | `/simulation/` | Digital twin parameter run |
| `POST` | `/simulation/whatif` | Scenario comparison |
| `GET` | `/alerts/` | Alert list + unread count |
| `PATCH` | `/alerts/{id}` | Mark read / resolve |
| `DELETE` | `/alerts/{id}` | Admin delete |
| `GET` | `/analytics/kpis` | Dashboard KPIs |
| `GET` | `/analytics/monthly` | Monthly bloom risk trend |
| `GET` | `/analytics/seasonal` | Seasonal risk distribution |
| `GET` | `/analytics/correlations` | Nitrate/phosphate vs bloom scatter |
| `GET` | `/analytics/recent-alerts` | Recent event stream |
| `GET` | `/datasets/` | Public registry — all verified datasets + real observation counts |
| `GET` | `/datasets/{id}` | Dataset detail — provenance, parameter stats, quality distribution, species |
| `GET` | `/datasets/map-locations` | Sites with **real** published coordinates only (no invented GPS) |
| `GET` | `/datasets/global-analytics` | Global aggregates by country / category, period, top species |
| `GET` | `/health/` | Model + system health |

---

## 🛠️ Local Development

### Prerequisites
- Node.js 18+ · Python 3.10+

### 1. Backend
```bash
cd backend
python -m venv venv
# Windows: .\venv\Scripts\activate   |   macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
- API: `http://localhost:8000` · Swagger: `http://localhost:8000/docs`
- Default DB is SQLite (`./aquabloom.db`); demo data seeds automatically on first run.
- Optional: copy `backend/.env.example` → `backend/.env` to override `DATABASE_URL`, `JWT_SECRET`, seed passwords, etc.

### 2. Frontend
```bash
cd frontend
npm install
cp .env.example .env   # VITE_API_URL=/api (uses the Vite proxy below)
npm run dev
```
- Open `http://localhost:3000`. The Vite dev server proxies `/api` → `http://localhost:8000`.

### 3. Retrain the model (optional)
```bash
cd demo_dataset && python generate_dataset.py
cd ../ml_model/training && python train_model.py
```
Outputs a fresh `ml_model/models/bloom_model.pkl`.

---

## ✅ Tests & CI

```bash
# Backend (from backend/)
.\venv\Scripts\python.exe -m pytest tests -q

# Frontend (from frontend/)
npm run test        # Vitest: risk taxonomy, formatting, API client, auth context
npm run build       # production build (type/compile check)
```

GitHub Actions (`.github/workflows/ci.yml`) runs backend `pytest` + frontend `build`/`test` on every push/PR.

---

## 🚀 Deployment

- **Frontend** (`aqua-bloom-v2.vercel.app`): `cd frontend && vercel deploy --prod`. The app calls the API same-origin via `/api` — `frontend/vercel.json` rewrites `/api/(.*)` → `https://aqua-bloom-backend.vercel.app/$1` and falls back all other routes to `/index.html` (SPA routing for `/datasets`, `/datasets/:id`, etc.).
- **Backend** (`aqua-bloom-backend.vercel.app`): `cd backend && vercel deploy --prod`. FastAPI runs as a serverless function. Env vars: `DATABASE_URL` (Neon Postgres, provisioned via the Vercel Neon marketplace integration), `JWT_SECRET`, `CORS_ORIGINS=https://aqua-bloom-v2.vercel.app`, `ENVIRONMENT=production`, `SEED_DEMO_DATA=true`. Tables are created and demo data seeded automatically on cold start; Alembic migrations live in `backend/migrations/`. `backend/.vercelignore` keeps local `*.db` files out of the upload (100 MB limit). Dataset imports: `cd backend && $env:DATABASE_URL="postgresql://..." .\venv\Scripts\python.exe -m scripts.import_<country>`.

---

*Developed for the AquaBloom AI Aquaculture Suite · 2026*
