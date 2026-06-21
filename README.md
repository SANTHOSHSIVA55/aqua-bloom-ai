# 🌊 AquaBloom AI

### Intelligent Harmful Algal Bloom Early Warning & Aquaculture Decision Support System

> **AI-Powered Aquaculture Safety**: Predict, simulate, and prevent harmful algal bloom (HAB) events using advanced machine learning, digital twins, and a state-of-the-art interactive cockpit.

---

## 🌐 Live Production Deployments

| Component | Status | Production Link |
| :--- | :---: | :--- |
| **📺 Frontend UI** | ![Vercel Deployment](https://img.shields.io/badge/Vercel-000000?style=flat&logo=vercel&logoColor=white) | 🚀 [aqua-bloom-v2.vercel.app](https://aqua-bloom-v2.vercel.app) |
| **⚙️ Backend API** | ![FastAPI Deployment](https://img.shields.io/badge/FastAPI-009688?style=flat&logo=fastapi&logoColor=white) | ⚡ [backend-liard-one-27.vercel.app](https://backend-liard-one-27.vercel.app) |
| **📚 API Docs** | ![Swagger UI](https://img.shields.io/badge/Swagger-85EA2D?style=flat&logo=swagger&logoColor=black) | 📖 [backend-liard-one-27.vercel.app/docs](https://backend-liard-one-27.vercel.app/docs) |

---

## 🎨 Design System & User Experience

AquaBloom AI has been upgraded to a **Premium Netflix-inspired Dark UI** featuring cutting-edge glassmorphic design and complete responsiveness:

*   **Vibrant Dark Aesthetic**: Deep-space/dark-ocean slate background (`#020617` / `#090d16`) contrasted with a signature glowing crimson (`#E50914`) early-warning color scheme.
*   **Glassmorphism**: Semi-transparent card overlays, sleek border gradients, and backdrops filtered with blur to emphasize high-priority telemetry.
*   **Fully Responsive & Adaptive**: Designed mobile-first and optimized across all major breakpoints:
    *   **Mobile (320px–480px)**: Collapsible navbar with responsive hamburger menu, wrap-around controls, stacked metric cards, and scrolling database logs.
    *   **Tablet & Laptop (481px–1024px)**: Fluid 2-column dashboard splits, scaling SVG charts, and interactive map sidebars.
    *   **Desktop & Widescreen (1025px+)**: Wide layouts with fully rendered gauges, 3D Canvas visualizers, and side-by-side analytics.
*   **Touch-Friendly Elements**: All buttons, inputs, and interactive targets adhere to a minimum size of `44px` with clear active/hover styles.
*   **Fluid Typography**: Heading and billboard elements scale fluidly using CSS `clamp()` (e.g., `font-size: clamp(2rem, 6vw, 5rem)`).
*   **Premium Iconography & Favicon**: Custom-crafted SVG favicon depicting a bio-monitoring loop combined with a glowing organic wave mimicking a digital 'N' curve.

---

## 🚀 Core Features

1.  **📊 Real-time Dashboard**: Live sensor data streams for Temperature, pH, Dissolved Oxygen (DO), Nitrates, Phosphates, Turbidity, and Salinity.
2.  **🔮 AI Bloom Prediction**: A supervised Random Forest classifier calculates the risk of algal blooms (0-100%) and categorizes the threat level (Low, Moderate, High, Critical) with a rule-based fallback.
3.  **📈 72-Hour Risk Forecast**: Dynamic time-series heatmaps and trend lines projecting risk parameters over the upcoming 3 days.
4.  **🌊 Digital Twin Simulation**: A interactive 3D Pond visualizer allowing operators to run "what-if" scenarios (e.g., adjusting temperature or chemical levels) to observe virtual bloom responses.
5.  **🗺️ Interactive Pond Risk Map**: Leaflet-powered geographical mapping of multiple aquaculture facilities, colored dynamically by real-time risk levels.
6.  **🔔 Smart Multi-level Alerts**: System triggers immediate notifications (Info, Warning, Critical) based on telemetry threshold violations and prediction models.
7.  **📉 Historical Analytics**: Multi-variable correlation matrices and seasonal trend graphs for deep analytical insight.

---

## 📁 Project Structure

```
aqua-bloom-ai/
├── frontend/                   # React 18 + Vite 5 + Tailwind CSS
│   ├── src/
│   │   ├── components/
│   │   │   ├── dashboard/      # Unified layout, Navbar (hamburger enabled), Metric cards
│   │   │   └── charts/         # Responsive Recharts templates & RiskGauge SVGs
│   │   ├── pages/
│   │   │   ├── LandingPage.jsx      # Cinematic hero section, features, CTA
│   │   │   ├── Dashboard.jsx        # Sensor dashboard & real-time telemetry
│   │   │   ├── Prediction.jsx       # Interactive AI forecasting parameters
│   │   │   ├── Forecast.jsx         # 72-hour risk forecast heatmaps
│   │   │   ├── Simulation.jsx       # Digital Twin pond simulator with 3D Canvas
│   │   │   ├── RiskMap.jsx          # Leaflet map displaying spatial pond threats
│   │   │   ├── Analytics.jsx        # Historical data analytics & tables
│   │   │   └── AlertsPage.jsx       # Alert rule configuration & logs
│   │   └── main.jsx
│   ├── public/                 # Static assets (including premium favicon.svg)
│   ├── tailwind.config.js       # Ocean-dark & Netflix-crimson design configuration
│   └── vercel.json              # Client routing redirect configurations
│
├── backend/                    # Python FastAPI REST API
│   ├── main.py                 # Core application router and CORS middleware
│   ├── vercel.json              # Serverless function configuration for Vercel
│   └── api/
│       ├── routes/              # Modular API endpoints
│       │   ├── predict.py       # ML predictive engine
│       │   ├── forecast.py      # Multi-day forecasting trends
│       │   ├── simulation.py    # Digital Twin sandbox logic
│       │   ├── sensor_data.py   # Database/mock sensor log queries
│       │   ├── history.py       # Historical analysis dataset logs
│       │   └── alerts.py        # Real-time alert handlers
│       └── services/            # Core business logic handlers
│
├── ml_model/                   # Machine Learning Models & Training
│   ├── training/               # Scikit-learn Random Forest model trainer
│   │   └── train_model.py
│   └── models/                 # Serialized model pickle files
│
├── database/                   # Database schemas
│   └── schema.sql              # PostgreSQL structure (Ponds, Telemetry, Alerts)
│
└── demo_dataset/               # Synthetic Data & Generators
    ├── generate_dataset.py     # Generates customized water quality CSVs
    └── pond_data.csv           # Base CSV dataset used for ML training
```

---

## 🧠 Machine Learning Engine

| Attribute | Specification |
| :--- | :--- |
| **Model Class** | Random Forest Classifier (`scikit-learn`) |
| **Features Analyzed** | Temperature (°C), pH, Dissolved Oxygen (mg/L), Nitrate (mg/L), Phosphate (mg/L), Turbidity (NTU), Salinity (ppt) |
| **Output Metrics** | Bloom probability (0–100%), Risk Level (Low/Moderate/High/Critical), Estimated Growth Rate |
| **Model Accuracy** | ~94% ROC-AUC on simulated datasets |
| **Fallback Protocol** | Automatic transition to heuristic rule-based logic if ML pickle is unavailable |

---

## 📡 API Reference

Interactive Swagger documentation is available at `/docs` when running the backend.

| Method | Endpoint | Description | Payload Example |
| :---: | :--- | :--- | :--- |
| `POST` | `/api/predict` | Computes bloom probability and risk details | `{ "temperature": 28.5, "ph": 8.2, "do_level": 4.5, "nitrate": 15.0, "phosphate": 2.5, "turbidity": 45.0, "salinity": 12.0 }` |
| `POST` | `/api/forecast` | Returns 72-hour hourly risk coordinates | `{ "pond_id": 1, "days": 3 }` |
| `POST` | `/api/simulation` | Simulates biological twin results | `{ "temperature": 31.0, "nitrate": 20.0, "days": 7 }` |
| `POST` | `/api/sensor-data` | Logs fresh pond sensor records | `{ "pond_id": 1, "temperature": 27.2, "ph": 7.9 }` |
| `GET` | `/api/alerts` | Fetches active and resolved notifications | *None* |
| `POST` | `/api/alerts/trigger` | Manually prompts alert validation | `{ "pond_id": 1 }` |

---

## 🛠️ Local Development & Quick Start

### Prerequisites
*   **Node.js** (v18+ recommended)
*   **Python** (v3.9+ recommended)
*   **PostgreSQL** (Optional, falls back to in-memory datasets)

---

### Step 1: Backend Setup
1.  Navigate into the `backend/` directory:
    ```bash
    cd backend
    ```
2.  Create a virtual environment and activate it:
    ```bash
    python -m venv venv
    # On Windows:
    .\venv\Scripts\activate
    # On macOS/Linux:
    source venv/bin/activate
    ```
3.  Install dependencies:
    ```bash
    pip install -r requirements.txt
    ```
4.  Launch the FastAPI server:
    ```bash
    uvicorn main:app --reload --port 8000
    ```
    *   The API server will start at: `http://localhost:8000`
    *   Swagger documentation is at: `http://localhost:8000/docs`

---

### Step 2: ML Model Training (Optional)
If you wish to retrain the Random Forest model:
1.  Navigate to `demo_dataset/` and generate synthetic telemetry data:
    ```bash
    cd demo_dataset
    python generate_dataset.py
    ```
2.  Navigate to `ml_model/training/` and run the training script:
    ```bash
    cd ../ml_model/training
    python train_model.py
    ```
    *   This outputs a fresh model file to `ml_model/models/bloom_model.pkl`.

---

### Step 3: Frontend Setup
1.  Navigate to the `frontend/` directory:
    ```bash
    cd ../../frontend
    ```
2.  Install packages:
    ```bash
    npm install
    ```
3.  Start the development server:
    ```bash
    npm run dev
    ```
    *   Open your browser and navigate to: `http://localhost:5173` (or the port indicated in your console).

---

### Step 4: Database Import (Optional)
To initialize the PostgreSQL database schema locally:
```bash
createdb aquabloom
psql aquabloom < database/schema.sql
```

---

## 🚀 Deployment Instructions

### Frontend (Vercel)
Install the Vercel CLI or deploy via Github integration:
```bash
cd frontend
vercel --prod
```

### Backend (Vercel)
FastAPI is configured to run as a serverless function on Vercel:
```bash
cd backend
vercel --prod
```

---

*Developed for the AquaBloom AI Aquaculture Suite · 2026*
