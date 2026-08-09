from fastapi import APIRouter

from api.core.config import settings
from api.core.database import engine
from api.services import model_service

router = APIRouter(prefix="/health", tags=["Health"])


@router.get("/")
def health():
    db_status = "ok"
    try:
        from sqlalchemy import text

        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception:
        db_status = "error"
    return {
        "status": "ok" if db_status == "ok" else "degraded",
        "service": "aqua-bloom-api",
        "version": settings.APP_VERSION,
        "environment": settings.ENVIRONMENT,
        "database": db_status,
        "model": model_service.get_model_info(),
    }
