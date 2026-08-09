from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from api.core.database import get_db
from api.core.deps import accessible_pond_ids, ensure_pond_accessible, get_current_user
from api.models.prediction import Prediction
from api.models.user import User
from api.schemas.prediction import PredictionHistory, PredictionOut, PredictionRequest
from api.services.prediction_service import run_prediction

router = APIRouter(prefix="/predictions", tags=["Predictions"])


@router.post("/", status_code=status.HTTP_201_CREATED)
def predict(
    body: PredictionRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if body.pond_id:
        ensure_pond_accessible(db, user, body.pond_id)
    result, prediction, alerts = run_prediction(db, body.pond_id, body.model_dump(exclude={"pond_id"}))
    return {
        "prediction": PredictionOut.model_validate(prediction),
        "metrics": result,
        "alerts_created": len(alerts),
    }


@router.get("/", response_model=PredictionHistory)
def prediction_history(
    pond_id: str | None = Query(default=None, max_length=36),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    ids = accessible_pond_ids(db, user)
    stmt = select(Prediction).order_by(Prediction.timestamp.desc())
    if pond_id:
        ensure_pond_accessible(db, user, pond_id)
        stmt = stmt.where(Prediction.pond_id == pond_id)
    elif ids:
        stmt = stmt.where(Prediction.pond_id.in_(ids))
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.limit(limit).offset(offset)).all()
    return PredictionHistory(
        predictions=[PredictionOut.model_validate(p) for p in rows],
        total=total,
    )
