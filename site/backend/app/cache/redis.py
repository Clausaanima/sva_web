"""Redis read-through cache (ADR-010, phase 11.10)."""
from __future__ import annotations

import json
import logging
import time
from collections.abc import Callable
from dataclasses import dataclass
from typing import Any, TypeVar

from app.core.config import get_settings
from app.observability.cache_metrics import record_cache_access

logger = logging.getLogger("sva.cache")

CACHE_NAMESPACE = "sva:v1"
CACHE_TTL_FAQ_SEC = 3600
CACHE_TTL_COMPANY_STATS_SEC = 1800
CACHE_TTL_CATALOG_FACETS_SEC = 300
LOCK_TTL_SEC = 10
LOCK_WAIT_SEC = 1.0
LOCK_POLL_INTERVAL_SEC = 0.05

T = TypeVar("T")

_redis_client: Any | None = None
_redis_disabled = False


def reset_redis_for_tests() -> None:
    global _redis_client, _redis_disabled
    _redis_client = None
    _redis_disabled = False


def get_redis() -> Any | None:
    global _redis_client, _redis_disabled
    if _redis_disabled:
        return None
    url = get_settings().redis_url
    if not url:
        return None
    if _redis_client is None:
        try:
            import redis

            _redis_client = redis.from_url(url, decode_responses=True)
            _redis_client.ping()
        except Exception:
            logger.debug("Redis unavailable, cache disabled", exc_info=True)
            _redis_disabled = True
            _redis_client = None
            return None
    return _redis_client


@dataclass(frozen=True)
class CacheResult:
    value: Any
    status: str  # HIT | MISS | BYPASS


def _full_key(key: str) -> str:
    return f"{CACHE_NAMESPACE}:{key}"


def cached_read(key: str, ttl: int, loader: Callable[[], T]) -> CacheResult[T]:
    """Read-through cache with per-key lock on miss (cache stampede guard)."""
    client = get_redis()
    if client is None:
        record_cache_access(key, "BYPASS")
        return CacheResult(loader(), "BYPASS")

    full_key = _full_key(key)
    lock_key = f"{full_key}:lock"
    acquired = False

    try:
        cached = client.get(full_key)
        if cached is not None:
            record_cache_access(key, "HIT")
            return CacheResult(json.loads(cached), "HIT")

        acquired = bool(client.set(lock_key, "1", nx=True, ex=LOCK_TTL_SEC))
        if not acquired:
            deadline = time.monotonic() + LOCK_WAIT_SEC
            while time.monotonic() < deadline:
                cached = client.get(full_key)
                if cached is not None:
                    record_cache_access(key, "HIT")
                    return CacheResult(json.loads(cached), "HIT")
                time.sleep(LOCK_POLL_INTERVAL_SEC)

        cached = client.get(full_key)
        if cached is not None:
            record_cache_access(key, "HIT")
            return CacheResult(json.loads(cached), "HIT")

        value = loader()
        client.setex(
            full_key,
            ttl,
            json.dumps(value, default=str, separators=(",", ":")),
        )
        record_cache_access(key, "MISS")
        return CacheResult(value, "MISS")
    except Exception:
        logger.debug("Redis read failed for key %s, bypassing cache", key, exc_info=True)
        record_cache_access(key, "BYPASS")
        return CacheResult(loader(), "BYPASS")
    finally:
        if acquired:
            try:
                client.delete(lock_key)
            except Exception:
                logger.debug(
                    "Failed to release cache lock %s",
                    lock_key,
                    exc_info=True,
                )


def purge_keys(pattern: str) -> int:
    """Delete keys matching `sva:v1:{pattern}` (glob with *)."""
    client = get_redis()
    if client is None:
        return 0
    full_pattern = _full_key(pattern)
    deleted = 0
    try:
        for key in client.scan_iter(match=full_pattern, count=200):
            deleted += int(client.delete(key))
    except Exception:
        logger.debug(
            "Redis purge partial failure for %s (deleted=%s)",
            full_pattern,
            deleted,
            exc_info=True,
        )
        return deleted
    return deleted
