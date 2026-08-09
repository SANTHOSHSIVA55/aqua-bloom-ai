from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from api.core.database import get_db
from api.core.deps import accessible_pond_ids, get_current_user
from api.models.user import User
from api.schemas.alert import AlertOut
from api.services import analytics_service

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/kpis")
def kpis(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return analytics_service.compute_kpis(db, accessible_pond_ids(db, user))


@router.get("/monthly")
def monthly(
    months: int = Query(12, ge=1, le=24),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return analytics_service.monthly_history(db, accessible_pond_ids(db, user), months)


@router.get("/seasonal")
def seasonal(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return analytics_service.seasonal_distribution(db, accessible_pond_ids(db, user))


@router.get("/correlations")
def correlations(
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return analytics_service.correlation_sample(db, accessible_pond_ids(db, user), limit)


@router.get("/recent-alerts")
def recent_alerts(
    limit: int = Query(5, ge=1, le=50),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    rows = analytics_service.recent_alerts(db, accessible_pond_ids(db, user), limit)
    return [AlertOut.model_validate(a) for a in rows]
