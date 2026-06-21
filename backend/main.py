from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api.routes import predict, forecast, simulation, sensor_data, history, alerts

app = FastAPI(
    title="AquaBloom AI API",
    description="AI-powered harmful algal bloom prediction & aquaculture decision support",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(predict.router, prefix="/predict", tags=["Prediction"])
app.include_router(forecast.router, prefix="/forecast", tags=["Forecast"])
app.include_router(simulation.router, prefix="/simulation", tags=["Simulation"])
app.include_router(sensor_data.router, prefix="/sensor-data", tags=["Sensor Data"])
app.include_router(history.router, prefix="/history", tags=["History"])
app.include_router(alerts.router, prefix="/alerts", tags=["Alerts"])


@app.get("/")
def root():
    return {
        "message": "AquaBloom AI API is running",
        "version": "1.0.0",
        "endpoints": ["/predict", "/forecast", "/simulation", "/sensor-data", "/history", "/alerts"]
    }


@app.get("/health")
def health():
    return {"status": "ok"}
