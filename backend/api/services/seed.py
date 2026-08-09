"""
Deterministic demo seeding (opt-in, disabled in production).

Generates a realistic but fully reproducible dataset so the platform is
usable out of the box in development. No randomness: identical across runs.
"""
from datetime import datetime, timedelta, timezone
from decimal import Decimal
import math

from sqlalchemy import func, select

from api.core.config import settings
from api.core.database import SessionLocal
from api.core.security import hash_password
from api.models.alert import Alert
from api.models.pond import Pond
from api.models.prediction import Prediction
from api.models.telemetry import PondData
from api.models.user import ROLE_ADMIN, ROLE_FARM_OWNER, ROLE_OPERATOR, User
from api.services import model_service

PONDS = [
    {
        "name": "Pond Alpha",
        "location": "Bacalar, Mexico",
        "latitude": Decimal("18.6786"),
        "longitude": Decimal("-88.3921"),
        "area_ha": Decimal("2.5"),
        "species": "Tilapia",
        "base_temp": 27.5,
    },
    {
        "name": "Pond Beta",
        "location": "Chetumal, Mexico",
        "latitude": Decimal("18.5036"),
        "longitude": Decimal("-88.3053"),
        "area_ha": Decimal("4.0"),
        "species": "Shrimp",
        "base_temp": 29.0,
    },
    {
        "name": "Pond Gamma",
        "location": "Mérida, Mexico",
        "latitude": Decimal("20.9674"),
        "longitude": Decimal("-89.5926"),
        "area_ha": Decimal("1.8"),
        "species": "Tilapia",
        "base_temp": 26.0,
    },
]

HISTORY_DAYS = 30
INTERVAL_HOURS = 4


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _reading_values(base_temp: float, hour_offset: int) -> dict:
    """Deterministic plausible sensor values (diurnal cycle + slow drift)."""
    h = hour_offset % 24
    day = hour_offset // 24
    temperature = round(base_temp + math.sin(h / 24 * 2 * math.pi) * 1.8 + day * 0.06, 2)
    ph = round(7.4 + math.sin(h / 8) * 0.2 + math.sin(day / 9) * 0.1, 2)
    do = round(6.4 + math.sin(h / 10) * 0.8 - day * 0.03, 2)
    nitrate = round(1.2 + math.sin(day / 5) * 0.6 + day * 0.02, 3)
    phosphate = round(0.18 + math.sin(day / 7) * 0.08, 4)
    turbidity = round(10 + math.sin(day / 6) * 4, 2)
    salinity = round(15 + math.sin(day / 11) * 1.5, 2)
    return {
        "temperature": temperature,
        "ph": ph,
        "do": do,
        "nitrate": nitrate,
        "phosphate": phosphate,
        "turbidity": turbidity,
        "salinity": salinity,
    }


def seed_database() -> None:
    db = SessionLocal()
    try:
        if db.scalar(select(func.count(User.id))) > 0:
            return  # already seeded

        admin = User(
            email="admin@aquabloom.ai",
            password_hash=hash_password(settings.SEED_ADMIN_PASSWORD),
            full_name="AquaBloom Administrator",
            role=ROLE_ADMIN,
        )
        owner = User(
            email="owner@aquabloom.ai",
            password_hash=hash_password(settings.SEED_OWNER_PASSWORD),
            full_name="Farm Owner Demo",
            role=ROLE_FARM_OWNER,
        )
        operator = User(
            email="operator@aquabloom.ai",
            password_hash=hash_password(settings.SEED_OPERATOR_PASSWORD),
            full_name="Operator Demo",
            role=ROLE_OPERATOR,
        )
        db.add_all([admin, owner, operator])
        db.flush()

        now = _utcnow()
        for pond_spec in PONDS:
            pond = Pond(
                name=pond_spec["name"],
                location=pond_spec["location"],
                latitude=pond_spec["latitude"],
                longitude=pond_spec["longitude"],
                area_ha=pond_spec["area_ha"],
                species=pond_spec["species"],
                owner_id=owner.id,
            )
            db.add(pond)
            db.flush()

            # Backfill history with deterministic values + a prediction each.
            total_points = HISTORY_DAYS * (24 // INTERVAL_HOURS)
            for i in range(total_points):
                ts = now - timedelta(hours=(total_points - i) * INTERVAL_HOURS)
                values = _reading_values(pond_spec["base_temp"], i)
                reading = PondData(
                    pond_id=pond.id,
                    **values,
                    timestamp=ts,
                    source="seed",
                )
                db.add(reading)
                db.flush()

                result = model_service.predict_bloom(values)
                prediction = Prediction(
                    pond_id=pond.id,
                    pond_data_id=reading.id,
                    bloom_probability=Decimal(result["bloom_probability"]),
                    risk_level=result["risk_level"],
                    growth_rate=Decimal(str(result.get("growth_rate", 0))),
                    dominant_factor=result.get("dominant_factor"),
                    confidence=Decimal(str(result.get("confidence", 0))),
                    model_used=result["model_used"],
                    model_version=result.get("model_version", "v1"),
                    recommendations=result.get("recommendations"),
                    timestamp=ts,
                )
                db.add(prediction)

            # A couple of realistic recent alerts on the first pond.
            if pond.name == "Pond Alpha":
                db.add_all(
                    [
                        Alert(
                            pond_id=pond.id,
                            alert_type="low_do",
                            level="high",
                            message="Dissolved oxygen dropped to 4.2 mg/L overnight",
                            read=False,
                            resolved=False,
                            created_at=now - timedelta(hours=6),
                        ),
                        Alert(
                            pond_id=pond.id,
                            alert_type="bloom_medium",
                            level="medium",
                            message="Bloom probability rising above 30% — monitor closely",
                            read=True,
                            resolved=True,
                            created_at=now - timedelta(days=2),
                        ),
                    ]
                )

        db.commit()
    finally:
        db.close()
