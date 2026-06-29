"""Redis read-through cache (phase 11.10)."""
from __future__ import annotations

import json
import uuid
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient

from app.cache.redis import (
    CACHE_NAMESPACE,
    cached_read,
    purge_keys,
    reset_redis_for_tests,
)
from app.main import app
from app.observability.cache_metrics import reset_cache_metrics

client = TestClient(app)
_HEADERS = {"X-Request-ID": str(uuid.uuid4())}


@pytest.fixture(autouse=True)
def _reset_cache_state():
    reset_redis_for_tests()
    reset_cache_metrics()
    yield
    reset_redis_for_tests()
    reset_cache_metrics()


def _mock_redis_store() -> tuple[MagicMock, dict[str, str]]:
    store: dict[str, str] = {}

    mock = MagicMock()

    def _get(key: str):
        return store.get(key)

    def _setex(key: str, _ttl: int, value: str):
        store[key] = value
        return True

    def _set(key: str, value: str, nx: bool = False, ex: int | None = None):
        if nx and key in store:
            return False
        store[key] = value
        return True

    def _delete(key: str):
        store.pop(key, None)
        return 1

    def _scan_iter(match: str, count: int = 100):
        prefix = match.replace("*", "")
        for key in list(store):
            if key.startswith(prefix.rstrip("*")):
                yield key

    mock.get.side_effect = _get
    mock.setex.side_effect = _setex
    mock.set.side_effect = _set
    mock.delete.side_effect = _delete
    mock.scan_iter.side_effect = _scan_iter
    return mock, store


def test_facets_miss_then_hit():
    mock_redis, _store = _mock_redis_store()
    with patch("app.cache.redis.get_redis", return_value=mock_redis):
        first = client.get(
            "/api/v1/meta/catalog/filters",
            params={"scope": "in_stock"},
            headers=_HEADERS,
        )
        second = client.get(
            "/api/v1/meta/catalog/filters",
            params={"scope": "in_stock"},
            headers=_HEADERS,
        )
    assert first.status_code == 200
    assert first.headers.get("x-cache") == "MISS"
    assert second.status_code == 200
    assert second.headers.get("x-cache") == "HIT"


def test_catalog_list_has_no_x_cache_hit():
    """Остатки / list — без Redis (private no-store)."""
    r = client.get("/api/v1/catalog", headers=_HEADERS)
    assert r.status_code == 200
    assert r.headers.get("x-cache") in (None, "BYPASS")
    body = r.json()
    assert "items" in body
    if body["items"]:
        assert "stock_quantity" in body["items"][0]


def test_purge_catalog_facets():
    mock_redis, store = _mock_redis_store()
    store[f"{CACHE_NAMESPACE}:catalog:facets:in_stock"] = json.dumps({"categories": []})
    store[f"{CACHE_NAMESPACE}:catalog:facets:transit"] = json.dumps({"categories": []})
    store[f"{CACHE_NAMESPACE}:faq:all"] = json.dumps({"categories": []})

    with patch("app.cache.redis.get_redis", return_value=mock_redis):
        deleted = purge_keys("catalog:facets:*")

    assert deleted == 2
    assert f"{CACHE_NAMESPACE}:faq:all" in store


def test_cached_read_unit_miss_then_hit():
    mock_redis, _store = _mock_redis_store()
    calls = {"n": 0}

    def loader():
        calls["n"] += 1
        return {"ok": True}

    with patch("app.cache.redis.get_redis", return_value=mock_redis):
        a = cached_read("company:stats", 60, loader)
        b = cached_read("company:stats", 60, loader)

    assert a.status == "MISS"
    assert b.status == "HIT"
    assert calls["n"] == 1
