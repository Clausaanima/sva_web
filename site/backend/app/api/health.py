from fastapi import APIRouter
from fastapi.responses import PlainTextResponse

from app import __version__
from app.core.database import check_database
from app.observability.metrics import render_prometheus

router = APIRouter(tags=["Health"])


@router.get("/health")
def health() -> dict:
    db_ok = check_database()
    return {
        "status": "ok" if db_ok else "degraded",
        "database": "ok" if db_ok else "error",
        "version": __version__,
    }


@router.get("/metrics")
def metrics() -> PlainTextResponse:
    """Prometheus text format (in-process counters, MVP)."""
    return PlainTextResponse(render_prometheus(), media_type="text/plain; version=0.0.4")
