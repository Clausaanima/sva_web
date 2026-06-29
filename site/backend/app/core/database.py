from collections.abc import Generator
from uuid import UUID

from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine, make_url
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings


def _engine_url(raw: str) -> str:
    return make_url(raw).render_as_string(hide_password=False)

_admin_engine: Engine | None = None
_admin_factory: sessionmaker[Session] | None = None
_api_engine: Engine | None = None
_api_factory: sessionmaker[Session] | None = None


def get_admin_engine() -> Engine:
    global _admin_engine, _admin_factory
    if _admin_engine is None:
        _admin_engine = create_engine(
            _engine_url(get_settings().database_url),
            pool_pre_ping=True,
            connect_args={"connect_timeout": 5},
        )
        _admin_factory = sessionmaker(bind=_admin_engine, autoflush=False, autocommit=False)
    return _admin_engine


def get_admin_session_factory() -> sessionmaker[Session]:
    get_admin_engine()
    assert _admin_factory is not None
    return _admin_factory


def get_api_engine() -> Engine:
    global _api_engine, _api_factory
    if _api_engine is None:
        _api_engine = create_engine(
            _engine_url(get_settings().api_database_url),
            pool_pre_ping=True,
            connect_args={"connect_timeout": 5},
        )
        _api_factory = sessionmaker(bind=_api_engine, autoflush=False, autocommit=False)
    return _api_engine


def get_api_session_factory() -> sessionmaker[Session]:
    get_api_engine()
    assert _api_factory is not None
    return _api_factory


def get_engine() -> Engine:
    """Admin engine (migrations, login lookup bypassing RLS)."""
    return get_admin_engine()


def get_db() -> Generator[Session, None, None]:
    db = get_api_session_factory()()
    try:
        yield db
    finally:
        db.close()


def get_admin_db() -> Generator[Session, None, None]:
    db = get_admin_session_factory()()
    try:
        yield db
    finally:
        db.close()


def set_rls_user(db: Session, user_id: UUID) -> None:
    # PostgreSQL SET LOCAL does not accept bind parameters.
    db.execute(text(f"SET LOCAL app.current_user_id = '{user_id}'"))


def check_database() -> bool:
    try:
        with get_engine().connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except Exception:
        return False
