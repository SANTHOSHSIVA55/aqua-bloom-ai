"""
Application configuration.

All settings are read from environment variables (optionally loaded from a
``.env`` file in the backend directory). Never hardcode production secrets.
"""
import os

from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), ".env"))


def _as_bool(value: str | None, default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in ("1", "true", "yes", "on")


def _as_int(value: str | None, default: int) -> int:
    try:
        return int(value) if value is not None else default
    except (TypeError, ValueError):
        return default


class Settings:
    APP_VERSION: str = "1.0.0"

    # Environment
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    DEBUG: bool = _as_bool(os.getenv("DEBUG"), ENVIRONMENT != "production")

    # Database. Defaults to a local SQLite file so the app runs without a
    # server; set DATABASE_URL to a PostgreSQL DSN in production, e.g.
    # postgresql+psycopg2://user:pass@host:5432/aquabloom
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./aquabloom.db")

    # Security / JWT
    JWT_SECRET: str = os.getenv("JWT_SECRET", "dev-only-change-me-9f8e7d6c5b4a32")
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = _as_int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES"), 30)
    REFRESH_TOKEN_EXPIRE_DAYS: int = _as_int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS"), 14)

    # CORS
    CORS_ORIGINS: list[str] = [
        o.strip()
        for o in os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:5173").split(",")
        if o.strip()
    ]

    # ML model artifact
    MODEL_PATH: str = os.getenv(
        "MODEL_PATH",
        os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "api", "models", "bloom_model.pkl"),
    )
    SCALER_PATH: str = os.getenv(
        "SCALER_PATH",
        os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "api", "models", "scaler.pkl"),
    )

    # Rate limiting
    RATE_LIMIT_DEFAULT: str = os.getenv("RATE_LIMIT_DEFAULT", "120/minute")
    RATE_LIMIT_PREDICT: str = os.getenv("RATE_LIMIT_PREDICT", "30/minute")
    RATE_LIMIT_AUTH: str = os.getenv("RATE_LIMIT_AUTH", "10/minute")

    # Pagination defaults
    DEFAULT_PAGE_SIZE: int = _as_int(os.getenv("DEFAULT_PAGE_SIZE"), 100)
    MAX_PAGE_SIZE: int = _as_int(os.getenv("MAX_PAGE_SIZE"), 500)

    # Seed flag: when TRUE, deterministic demo data is seeded on startup when
    # the database is empty. Disabled by default in production.
    SEED_DEMO_DATA: bool = _as_bool(os.getenv("SEED_DEMO_DATA"), ENVIRONMENT != "production")

    # Demo account passwords (dev only; override via env in any real deployment)
    SEED_ADMIN_PASSWORD: str = os.getenv("SEED_ADMIN_PASSWORD", "Admin!1234")
    SEED_OWNER_PASSWORD: str = os.getenv("SEED_OWNER_PASSWORD", "Owner!1234")
    SEED_OPERATOR_PASSWORD: str = os.getenv("SEED_OPERATOR_PASSWORD", "Operator!1234")


settings = Settings()
