from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from api.core.database import get_db
from api.core.deps import accessible_pond_ids, ensure_pond_accessible, get_current_user, require_roles
from api.models.alert import Alert
from api.models.user import ROLE_ADMIN, ROLE_OPERATOR, User
from api.schemas.alert import AlertList, AlertOut, AlertTrigger, AlertUpdate
from api.services.alert_service import evaluate_alerts

router = APIRouter(prefix="/alerts", tags=["Alerts"])


def _scoped(db: Session, user: User, pond_id: str | None = None, unread_only: bool = False, resolved_only: bool = False):
    ids = accessible_pond_ids(db, user)
    stmt = select(Alert).order_by(Alert.created_at.desc())
    if pond_id:
        stmt = stmt.where(Alert.pond_id == pond_id)
    elif ids:
        stmt = stmt.where(Alert.pond_id.in_(ids))
    else:
        # User has no ponds: only global (pond_id IS NULL) alerts are visible.
        stmt = stmt.where(Alert.pond_id.is_(None))
    if unread_only:
        stmt = stmt.where(Alert.read.is_(False))
    if resolved_only:
        stmt = stmt.where(Alert.resolved.is_(True))
    return stmt


@router.get("/", response_model=AlertList)
def list_alerts(
    pond_id: str | None = Query(default=None, max_length=36),
    unread_only: bool = Query(False),
    resolved_only: bool = Query(False),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if pond_id:
        ensure_pond_accessible(db, user, pond_id)
    stmt = _scoped(db, user, pond_id=pond_id, unread_only=unread_only, resolved_only=resolved_only)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.limit(limit).offset(offset)).all()
    unread_stmt = _scoped(db, user, pond_id=pond_id, unread_only=True)
    unread = db.scalar(select(func.count()).select_from(unread_stmt.subquery())) or 0
    return AlertList(
        alerts=[AlertOut.model_validate(a) for a in rows],
        total=total,
        unread=unread,
    )


@router.get("/unread-count")
def unread_count(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    ids = accessible_pond_ids(db, user)
    stmt = select(Alert).where(Alert.read.is_(False))
    if ids:
        stmt = stmt.where(Alert.pond_id.in_(ids))
    else:
        stmt = stmt.where(Alert.pond_id.is_(None))
    count = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    return {"unread": count}


@router.patch("/{alert_id}", response_model=AlertOut)
def update_alert(
    alert_id: str,
    body: AlertUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    alert = db.get(Alert, alert_id)
    if alert is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")
    ids = accessible_pond_ids(db, user)
    if alert.pond_id is not None and alert.pond_id not in ids:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
    data = body.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(alert, key, value)
    db.commit()
    db.refresh(alert)
    return alert


@router.post("/trigger", status_code=status.HTTP_201_CREATED)
def trigger_alert(
    body: AlertTrigger,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(ROLE_ADMIN, ROLE_OPERATOR)),
):
    if body.pond_id:
        ensure_pond_accessible(db, user, body.pond_id)
    payload = body.model_dump()
    created = []
    for alert_data in evaluate_alerts(payload):
        alert = Alert(**alert_data)
        db.add(alert)
        db.flush()
        db.refresh(alert)
        created.append(AlertOut.model_validate(alert))
    db.commit()
    return {"created": len(created), "alerts": created}


@router.delete("/{alert_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_alert(
    alert_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(ROLE_ADMIN)),
):
    alert = db.get(Alert, alert_id)
    if alert is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")
    db.delete(alert)
    db.commit()
