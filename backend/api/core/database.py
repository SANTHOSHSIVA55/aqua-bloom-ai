"""
Database engine, session and declarative base.

Uses the ``DATABASE_URL`` from settings. SQLite (dev/test default) is handled
with a StaticPool when the URL is in-memory so that FastAPI dependency
injection shares a single connection. PostgreSQL is used in production.
"""
from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from api.core.config import settings

DB_IS_SQLITE = settings.DATABASE_URL.startswith("sqlite")
ENGINE_KWARGS: dict = {"pool_pre_ping": True}
if DB_IS_SQLITE:
    ENGINE_KWARGS["connect_args"] = {"check_same_thread": False}
    if ":memory:" in settings.DATABASE_URL:
        ENGINE_KWARGS["poolclass"] = __import__("sqlalchemy.pool", fromlist=["StaticPool"]).StaticPool

engine = create_engine(settings.DATABASE_URL, **ENGINE_KWARGS)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
