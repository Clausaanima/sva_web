"""Middleware: record request count and latency."""
from __future__ import annotations

from collections.abc import Callable

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

from app.observability.metrics import start_timer


class HttpMetricsMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        timer = start_timer(request.method, request.url.path)
        response = await call_next(request)
        timer.observe(response.status_code)
        return response
