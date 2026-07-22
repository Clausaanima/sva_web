"""Rate limiting: Redis-first, in-process fallback (P2-14).

При нескольких gunicorn-воркерах (P0-1) in-process счётчики независимы
на каждый воркер → эффективный лимит умножается на WEB_CONCURRENCY.
Redis даёт единый лимит для всего процесса. Fallback на in-process,
если Redis недоступен (graceful degradation, ADR-010).
"""
from __future__ import annotations

import logging
import threading
import time

logger = logging.getLogger("sva.rate_limit")

_MAX_HITS_ENTRIES = 4096


class FixedWindowRateLimiter:
    """In-process fallback. Используется, когда Redis недоступен."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._hits: dict[str, tuple[int, float]] = {}

    def _evict_stale(self, now: float, window_sec: int) -> None:
        """Удаляем истёкшие записи, чтобы dict не рос бесконечно."""
        if len(self._hits) < _MAX_HITS_ENTRIES:
            return
        cutoff = now - window_sec
        stale = [k for k, (_, ts) in self._hits.items() if ts < cutoff]
        for k in stale:
            del self._hits[k]

    def check(self, key: str, limit: int, window_sec: int) -> tuple[bool, int]:
        """Return (allowed, retry_after_sec)."""
        now = time.monotonic()
        with self._lock:
            self._evict_stale(now, window_sec)
            count, window_start = self._hits.get(key, (0, now))
            if now - window_start >= window_sec:
                count, window_start = 0, now
            if count >= limit:
                retry = int(window_sec - (now - window_start)) + 1
                return False, max(retry, 1)
            self._hits[key] = (count + 1, window_start)
            return True, 0


class RedisFixedWindowRateLimiter:
    """Distributed fixed-window limiter через Redis INCR+EXPIRE (P2-14)."""

    def __init__(self, namespace: str = "sva:rl") -> None:
        self._namespace = namespace

    def _get_client(self) -> object | None:
        try:
            from app.cache.redis import get_redis
            return get_redis()
        except Exception:
            return None

    def check(self, key: str, limit: int, window_sec: int) -> tuple[bool, int]:
        """Return (allowed, retry_after_sec). Raises на ошибках Redis (caller должен fallback)."""
        client = self._get_client()
        if client is None:
            raise RuntimeError("Redis unavailable")
        full_key = f"{self._namespace}:{key}"
        count = client.incr(full_key)
        if count == 1:
            client.expire(full_key, window_sec)
        if count > limit:
            ttl = client.ttl(full_key)
            return False, max(int(ttl), 1)
        return True, 0


class HybridRateLimiter:
    """Redis-first с автоматическим fallback на in-process (P2-14)."""

    def __init__(self, namespace: str = "sva:rl") -> None:
        self._redis = RedisFixedWindowRateLimiter(namespace)
        self._local = FixedWindowRateLimiter()

    def check(self, key: str, limit: int, window_sec: int) -> tuple[bool, int]:
        try:
            return self._redis.check(key, limit, window_sec)
        except Exception:
            logger.debug(
                "Redis rate-limit failed for key %s, falling back to in-process", key
            )
            return self._local.check(key, limit, window_sec)

    def reset_for_tests(self) -> None:
        """Сброс состояния для изоляции тестов."""
        with self._local._lock:
            self._local._hits.clear()


login_rate_limiter: FixedWindowRateLimiter | HybridRateLimiter = HybridRateLimiter(
    namespace="sva:rl:login"
)

LOGIN_RATE_LIMIT = 10
LOGIN_RATE_WINDOW_SEC = 60
