import logging
import secrets

from fastapi import APIRouter, Header, HTTPException, Response
from fastapi.responses import PlainTextResponse

from app import __version__
from app.core.config import get_settings
from app.core.database import check_database
from app.observability.metrics import render_prometheus

router = APIRouter(tags=["Health"])
_log = logging.getLogger("sva.health")


def _check_redis() -> str:
    try:
        from app.cache.redis import get_redis

        r = get_redis()
        if r is None:
            return "bypass"
        r.ping()
        return "ok"
    except Exception:
        return "error"


@router.get("/health")
def health(response: Response) -> dict:
    db_ok = check_database()
    if not db_ok:
        _log.warning("Health check: database unavailable")
        response.status_code = 503

    settings = get_settings()
    result: dict = {
        "status": "ok" if db_ok else "degraded",
        "database": "ok" if db_ok else "error",
        "version": __version__,
    }
    if settings.redis_url:
        result["cache"] = _check_redis()
    return result


@router.get("/metrics")
def metrics(authorization: str | None = Header(default=None)) -> PlainTextResponse:
    """Prometheus text format (in-process counters).

    В production требует заголовок `Authorization: Bearer <METRICS_TOKEN>`.
    Если METRICS_TOKEN не задан — 404 (как раньше).
    В не-production-окружении открыт без авторизации.
    """
    settings = get_settings()
    token = settings.metrics_token

    if settings.is_production:
        if not token:
            raise HTTPException(status_code=404, detail="Not Found")
        provided = (authorization or "").removeprefix("Bearer ").strip()
        if not provided or not secrets.compare_digest(provided, token):
            raise HTTPException(status_code=401, detail="Unauthorized")

    return PlainTextResponse(render_prometheus(), media_type="text/plain; version=0.0.4")
