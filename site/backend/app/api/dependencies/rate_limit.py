from fastapi import Request

from app.api.exceptions import ApiException
from app.core.rate_limit import (
    LOGIN_RATE_LIMIT,
    LOGIN_RATE_WINDOW_SEC,
    login_rate_limiter,
)


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.client:
        return request.client.host
    return "unknown"


def enforce_login_rate_limit(request: Request) -> None:
    ip = _client_ip(request)
    allowed, retry_after = login_rate_limiter.check(
        f"login:{ip}",
        LOGIN_RATE_LIMIT,
        LOGIN_RATE_WINDOW_SEC,
    )
    if not allowed:
        raise ApiException(
            429,
            "RATE_LIMITED",
            "Слишком много попыток входа. Повторите позже.",
            subcode="LOGIN_RATE_LIMIT",
            retry_after_sec=retry_after,
        )
