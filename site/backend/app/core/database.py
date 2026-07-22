import logging
import time
from collections.abc import Generator
from uuid import UUID

from sqlalchemy import create_engine, event, text
from sqlalchemy.engine import Engine, make_url
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings

_sql_logger = logging.getLogger("sva.slow_sql")


def _engine_url(raw: str) -> str:
    return make_url(raw).render_as_string(hide_password=False)


def _attach_slow_query_listener(engine: Engine) -> None:
    """Логировать SQL-запросы, занявшие дольше slow_sql_threshold_ms (P3-15)."""

    @event.listens_for(engine, "before_cursor_execute")
    def _before(conn, cursor, statement, parameters, context, executemany):  # noqa: ANN001
        conn.info.setdefault("_sva_sql_start", time.perf_counter())

    @event.listens_for(engine, "after_cursor_execute")
    def _after(conn, cursor, statement, parameters, context, executemany):  # noqa: ANN001
        started = conn.info.pop("_sva_sql_start", None) or time.perf_counter()
        elapsed_ms = (time.perf_counter() - started) * 1000
        threshold = get_settings().slow_sql_threshold_ms
        if elapsed_ms >= threshold:
            short_stmt = " ".join(statement.split())[:200]
            _sql_logger.warning(
                "SLOW_SQL duration_ms=%.0f stmt=%.200s",
                elapsed_ms,
                short_stmt,
            )


def _connect_args(statement_timeout_ms: int) -> dict:
    args: dict = {"connect_timeout": 5}
    if statement_timeout_ms and statement_timeout_ms > 0:
        # psycopg передаёт libpq options; SET на уровне соединения.
        args["options"] = f"-c statement_timeout={statement_timeout_ms}"
    return args

_admin_engine: Engine | None = None
_admin_factory: sessionmaker[Session] | None = None
_api_engine: Engine | None = None
_api_factory: sessionmaker[Session] | None = None


def get_admin_engine() -> Engine:
    global _admin_engine, _admin_factory
    if _admin_engine is None:
        settings = get_settings()
        _admin_engine = create_engine(
            _engine_url(settings.database_url),
            pool_pre_ping=True,
            pool_size=settings.db_pool_size,
            max_overflow=settings.db_max_overflow,
            pool_recycle=settings.db_pool_recycle_sec,
            connect_args=_connect_args(settings.db_admin_statement_timeout_ms),
        )
        _attach_slow_query_listener(_admin_engine)
        _admin_factory = sessionmaker(bind=_admin_engine, autoflush=False, autocommit=False)
    return _admin_engine


def get_admin_session_factory() -> sessionmaker[Session]:
    get_admin_engine()
    assert _admin_factory is not None
    return _admin_factory


def get_api_engine() -> Engine:
    global _api_engine, _api_factory
    if _api_engine is None:
        settings = get_settings()
        _api_engine = create_engine(
            _engine_url(settings.api_database_url),
            pool_pre_ping=True,
            pool_size=settings.db_pool_size,
            max_overflow=settings.db_max_overflow,
            pool_recycle=settings.db_pool_recycle_sec,
            connect_args=_connect_args(settings.db_statement_timeout_ms),
        )
        _attach_slow_query_listener(_api_engine)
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
    # set_config(name, value, is_local=true) принимает bind-параметр — без f-string (H3-1).
    db.execute(
        text("SELECT set_config('app.current_user_id', :uid, true)"),
        {"uid": str(user_id)},
    )


def check_database() -> bool:
    try:
        with get_engine().connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except Exception:
        _sql_logger.warning("check_database failed", exc_info=True)
        return False
