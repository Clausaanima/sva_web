"""Middleware: record request count, latency, and log slow requests (P3-15)."""
from __future__ import annotations

import logging
import time
from collections.abc import Callable

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

from app.observability.metrics import start_timer

logger = logging.getLogger("sva.slow_request")

_SKIP_LOG_PATHS = frozenset({"/health", "/metrics"})


class HttpMetricsMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        started = time.perf_counter()
        timer = start_timer(request.method, request.url.path)
        response = await call_next(request)
        duration_ms = (time.perf_counter() - started) * 1000
        timer.observe(response.status_code)

        path = request.url.path
        if path not in _SKIP_LOG_PATHS:
            from app.core.config import get_settings

            threshold = get_settings().slow_request_threshold_ms
            if duration_ms >= threshold:
                request_id = response.headers.get("X-Request-ID", "-")
                logger.warning(
                    "SLOW_REQUEST method=%s path=%s status=%s duration_ms=%.0f request_id=%s",
                    request.method,
                    path,
                    response.status_code,
                    duration_ms,
                    request_id,
                )

        return response
