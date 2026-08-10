"""
Shared FastAPI dependencies: authentication, role checks and tenant scoping.
"""
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from api.core.database import get_db
from api.core.security import decode_token
from api.models.pond import Pond, PondOperator
from api.models.user import ROLE_ADMIN, User

bearer_scheme = HTTPBearer(auto_error=False)

_credentials_exc = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Invalid or expired credentials",
    headers={"WWW-Authenticate": "Bearer"},
)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None:
        raise _credentials_exc
    try:
        payload = decode_token(credentials.credentials)
    except jwt.PyJWTError:
        raise _credentials_exc
    if payload.get("type") != "access":
        raise _credentials_exc
    user = db.get(User, payload.get("sub"))
    if user is None or not user.is_active:
        raise _credentials_exc
    return user


def require_roles(*roles: str):
    def checker(user: User = Depends(get_current_user)) -> User:
        if user.role != ROLE_ADMIN and user.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions",
            )
        return user

    return checker


def accessible_pond_ids(db: Session, user: User) -> list[str]:
    """Ponds the user is allowed to read: owned, assigned, or all for admins.

    Research ponds (``data_type='public_research'``) come from public datasets,
    so every authenticated user can read them.
    """
    if user.role == ROLE_ADMIN:
        return [row[0] for row in db.execute(select(Pond.id)).all()]
    ids = [row[0] for row in db.execute(select(Pond.id).where(Pond.owner_id == user.id)).all()]
    ids += [
        row[0]
        for row in db.execute(
            select(PondOperator.pond_id).where(PondOperator.user_id == user.id)
        ).all()
    ]
    ids += [
        row[0]
        for row in db.execute(
            select(Pond.id).where(Pond.data_type == "public_research")
        ).all()
    ]
    return list(dict.fromkeys(ids))


def ensure_pond_accessible(db: Session, user: User, pond_id: str) -> Pond:
    if user.role == ROLE_ADMIN:
        pond = db.get(Pond, pond_id)
    else:
        pond = db.scalar(
            select(Pond)
            .where(
                Pond.id == pond_id,
                or_(
                    Pond.owner_id == user.id,
                    Pond.id.in_(select(PondOperator.pond_id).where(PondOperator.user_id == user.id)),
                    Pond.data_type == "public_research",
                ),
            )
        )
    if pond is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pond not found")
    return pond
