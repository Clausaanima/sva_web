"""Rate limiter (phase 11.12)."""
import uuid

import pytest
from fastapi.testclient import TestClient

from app.core.rate_limit import FixedWindowRateLimiter, login_rate_limiter
from app.main import app

client = TestClient(app)
_HEADERS = {"X-Request-ID": str(uuid.uuid4())}


def test_fixed_window_blocks_after_limit():
    limiter = FixedWindowRateLimiter()
    for _ in range(5):
        allowed, _ = limiter.check("k", 5, 60)
        assert allowed
    allowed, retry = limiter.check("k", 5, 60)
    assert not allowed
    assert retry >= 1


@pytest.mark.integration
def test_login_rate_limit_returns_429():
    login_rate_limiter.reset_for_tests()
    payload = {"username": "nobody", "password": "wrong"}
    for _ in range(10):
        r = client.post("/api/v1/auth/login", json=payload, headers=_HEADERS)
        assert r.status_code in (401, 429)
    blocked = client.post("/api/v1/auth/login", json=payload, headers=_HEADERS)
    assert blocked.status_code == 429
    body = blocked.json()
    assert body["error_code"] == "RATE_LIMITED"
    assert body["subcode"] == "LOGIN_RATE_LIMIT"
    assert blocked.headers.get("retry-after")
