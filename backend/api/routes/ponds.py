from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from api.core.database import get_db
from api.core.deps import accessible_pond_ids, ensure_pond_accessible, get_current_user, require_roles
from api.models.pond import Pond
from api.models.user import ROLE_ADMIN, ROLE_FARM_OWNER, User
from api.schemas.pond import PondCreate, PondOut, PondStatusOut, PondUpdate
from api.schemas.telemetry import TelemetryOut
from api.services import model_service
from api.services.research_service import research_stats, research_stats_batch
from api.services.telemetry_service import latest_reading

router = APIRouter(prefix="/ponds", tags=["Ponds"])


def _to_status_out(pond: Pond, db: Session, include_risk: bool = True, stats: dict | None = None) -> PondStatusOut:
    out = PondStatusOut.model_validate(pond)
    if pond.dataset:
        out.dataset_name = pond.dataset.name
    if out.data_type == "public_research":
        # Historical research data: provenance stats only, never a fabricated live risk.
        s = stats if stats is not None else research_stats(db, pond.id)
        out.observation_count = s.get("observation_count")
        out.first_observed_at = s.get("first_observed_at")
        out.last_observed_at = s.get("last_observed_at")
        return out
    reading = latest_reading(db, pond.id)
    if reading:
        out.latest = TelemetryOut.model_validate(reading)
        out.last_updated = reading.timestamp
        if include_risk:
            prediction = model_service.predict_bloom(
                {
                    "temperature": float(reading.temperature),
                    "ph": float(reading.ph),
                    "do": float(reading.do),
                    "nitrate": float(reading.nitrate),
                    "phosphate": float(reading.phosphate),
                    "turbidity": float(reading.turbidity),
                    "salinity": float(reading.salinity),
                }
            )
            out.bloom_probability = float(prediction["bloom_probability"])
            out.risk_level = prediction["risk_level"]
    return out


@router.get("/", response_model=list[PondStatusOut])
def list_ponds(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """All ponds the current user can access, with latest telemetry + risk.

    Research ponds carry historical observation stats instead of a live risk.
    """
    ids = accessible_pond_ids(db, user)
    if not ids:
        return []
    ponds = db.query(Pond).filter(Pond.id.in_(ids)).order_by(Pond.name).all()
    research_ids = [p.id for p in ponds if p.data_type == "public_research"]
    stats_map = research_stats_batch(db, research_ids) if research_ids else {}
    return [_to_status_out(p, db, stats=stats_map.get(p.id)) for p in ponds]


@router.get("/{pond_id}", response_model=PondStatusOut)
def get_pond(
    pond_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    pond = ensure_pond_accessible(db, user, pond_id)
    return _to_status_out(pond, db)


@router.post("/", response_model=PondOut, status_code=status.HTTP_201_CREATED)
def create_pond(
    body: PondCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(ROLE_ADMIN, ROLE_FARM_OWNER)),
):
    pond = Pond(
        name=body.name,
        location=body.location,
        latitude=Decimal(str(body.latitude)),
        longitude=Decimal(str(body.longitude)),
        area_ha=Decimal(str(body.area_ha)),
        species=body.species,
        owner_id=user.id,
    )
    db.add(pond)
    db.commit()
    db.refresh(pond)
    return pond


@router.patch("/{pond_id}", response_model=PondOut)
def update_pond(
    pond_id: str,
    body: PondUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(ROLE_ADMIN, ROLE_FARM_OWNER)),
):
    pond = ensure_pond_accessible(db, user, pond_id)
    data = body.model_dump(exclude_unset=True)
    if "latitude" in data and data["latitude"] is not None:
        data["latitude"] = Decimal(str(data["latitude"]))
    if "longitude" in data and data["longitude"] is not None:
        data["longitude"] = Decimal(str(data["longitude"]))
    if "area_ha" in data and data["area_ha"] is not None:
        data["area_ha"] = Decimal(str(data["area_ha"]))
    for key, value in data.items():
        setattr(pond, key, value)
    db.commit()
    db.refresh(pond)
    return pond


@router.delete("/{pond_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_pond(
    pond_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(ROLE_ADMIN, ROLE_FARM_OWNER)),
):
    pond = ensure_pond_accessible(db, user, pond_id)
    db.delete(pond)
    db.commit()
