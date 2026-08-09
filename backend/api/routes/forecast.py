from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from api.core.database import get_db
from api.core.deps import accessible_pond_ids, ensure_pond_accessible, get_current_user
from api.models.prediction import Forecast
from api.models.user import User
from api.schemas.forecast import ForecastOut, ForecastRequest
from api.services import forecast_service

router = APIRouter(prefix="/forecast", tags=["Forecast"])


@router.post("/", response_model=ForecastOut, status_code=status.HTTP_201_CREATED)
def create_forecast(
    body: ForecastRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if body.pond_id:
        ensure_pond_accessible(db, user, body.pond_id)
    data = forecast_service.generate_forecast(body.model_dump())
    forecast = Forecast(
        pond_id=body.pond_id,
        generated_at=datetime.fromisoformat(data["generated_at"]),
        horizon_hours=data["horizon_hours"],
        model_used=data["model_used"],
        model_version=data["model_version"],
        data=data["data"],
        summary=data["summary"],
    )
    db.add(forecast)
    db.commit()
    db.refresh(forecast)
    out = ForecastOut.model_validate(forecast)
    out.id = forecast.id
    return out


@router.get("/history", response_model=list[ForecastOut])
def forecast_history(
    pond_id: str | None = Query(default=None, max_length=36),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    ids = accessible_pond_ids(db, user)
    stmt = select(Forecast).order_by(Forecast.generated_at.desc()).limit(limit)
    if pond_id:
        ensure_pond_accessible(db, user, pond_id)
        stmt = stmt.where(Forecast.pond_id == pond_id)
    elif ids:
        stmt = stmt.where(Forecast.pond_id.in_(ids))
    rows = db.scalars(stmt).all()
    return [ForecastOut.model_validate(f) for f in rows]
