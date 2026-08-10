from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from starlette.exceptions import HTTPException as StarletteHTTPException

from api.core.config import settings
from api.core.database import Base, engine
from api.core.exceptions import AppError
from api.core.logging import RequestIDMiddleware
from api.core.rate_limit import limiter
from api.routes import alerts, analytics, auth, datasets, forecast, health, ponds, predictions, sensor_data, simulation

# Ensure models are registered with Base.metadata before create_all.
from api.models import alert as _alert  # noqa: F401
from api.models import dataset as _dataset  # noqa: F401
from api.models import pond as _pond  # noqa: F401
from api.models import prediction as _prediction  # noqa: F401
from api.models import telemetry as _telemetry  # noqa: F401
from api.models import user as _user  # noqa: F401

ROUTES = ["/auth", "/ponds", "/sensor-data", "/predictions", "/forecast", "/simulation", "/alerts", "/analytics", "/datasets"]


def create_app() -> FastAPI:
    app = FastAPI(
        title="AquaBloom AI API",
        description="AI-powered harmful algal bloom prediction & aquaculture decision support",
        version="1.0.0",
        docs_url="/docs" if settings.ENVIRONMENT != "production" else None,
        redoc_url=None,
        openapi_url="/openapi.json" if settings.ENVIRONMENT != "production" else None,
    )

    app.state.limiter = limiter

    # CORS: explicit allow-list, credentials only with specific origins.
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "DELETE"],
        allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
    )
    app.add_middleware(SlowAPIMiddleware)
    app.add_middleware(RequestIDMiddleware)

    # Security headers
    @app.middleware("http")
    async def security_headers(request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Cache-Control"] = "no-store"
        return response

    @app.exception_handler(RateLimitExceeded)
    async def rate_limit_handler(request: Request, exc: RateLimitExceeded):
        return JSONResponse(status_code=429, content={"detail": "Too many requests. Please slow down."})

    @app.exception_handler(AppError)
    async def app_error_handler(request: Request, exc: AppError):
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail or exc.message})

    @app.exception_handler(StarletteHTTPException)
    async def http_exception_handler(request: Request, exc: StarletteHTTPException):
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(request: Request, exc: RequestValidationError):
        return JSONResponse(
            status_code=422,
            content={"detail": "Request validation failed", "errors": exc.errors()},
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception):
        return JSONResponse(status_code=500, content={"detail": "Internal server error"})

    app.include_router(auth.router)
    app.include_router(ponds.router)
    app.include_router(sensor_data.router)
    app.include_router(predictions.router)
    app.include_router(forecast.router)
    app.include_router(simulation.router)
    app.include_router(alerts.router)
    app.include_router(analytics.router)
    app.include_router(datasets.router)
    app.include_router(health.router)

    @app.get("/")
    def root():
        return {
            "message": "AquaBloom AI API is running",
            "version": "1.0.0",
            "endpoints": ROUTES,
        }

    return app


app = create_app()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    if settings.SEED_DEMO_DATA:
        from api.services.seed import seed_database

        seed_database()
    yield


app.router.lifespan_context = lifespan
