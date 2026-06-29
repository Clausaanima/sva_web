"""In-process fixed-window rate limiter (phase 11.12)."""
from __future__ import annotations

import threading
import time


class FixedWindowRateLimiter:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._hits: dict[str, tuple[int, float]] = {}

    def check(self, key: str, limit: int, window_sec: int) -> tuple[bool, int]:
        """Return (allowed, retry_after_sec)."""
        now = time.monotonic()
        with self._lock:
            count, window_start = self._hits.get(key, (0, now))
            if now - window_start >= window_sec:
                count, window_start = 0, now
            if count >= limit:
                retry = int(window_sec - (now - window_start)) + 1
                return False, max(retry, 1)
            self._hits[key] = (count + 1, window_start)
            return True, 0


login_rate_limiter = FixedWindowRateLimiter()

LOGIN_RATE_LIMIT = 10
LOGIN_RATE_WINDOW_SEC = 60
