"""HTTP Cache-Control and ETag (phase 11.6, CACHE-01)."""
import uuid

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)
_HEADERS = {"X-Request-ID": str(uuid.uuid4())}


def test_cache_01_faq_has_cache_control_and_etag():
    r = client.get("/api/v1/faq", headers=_HEADERS)
    assert r.status_code == 200, r.text
    cache = r.headers.get("cache-control", "")
    assert "max-age=3600" in cache
    assert "public" in cache
    etag = r.headers.get("etag")
    assert etag
    assert etag.startswith('W/"')


def test_cache_01_faq_if_none_match_returns_304():
    first = client.get("/api/v1/faq", headers=_HEADERS)
    assert first.status_code == 200
    etag = first.headers["etag"]
    second = client.get(
        "/api/v1/faq",
        headers={**_HEADERS, "If-None-Match": etag},
    )
    assert second.status_code == 304
    assert second.headers.get("etag") == etag


def test_company_stats_has_cache_control_and_etag():
    r = client.get("/api/v1/meta/company/stats", headers=_HEADERS)
    assert r.status_code == 200
    cache = r.headers.get("cache-control", "")
    assert "max-age=1800" in cache
    assert r.headers.get("etag")


def test_company_stats_if_none_match_returns_304():
    first = client.get("/api/v1/meta/company/stats", headers=_HEADERS)
    etag = first.headers["etag"]
    second = client.get(
        "/api/v1/meta/company/stats",
        headers={**_HEADERS, "If-None-Match": etag},
    )
    assert second.status_code == 304


def test_catalog_filters_public_cache():
    r = client.get(
        "/api/v1/meta/catalog/filters",
        params={"scope": "in_stock"},
        headers=_HEADERS,
    )
    assert r.status_code == 200
    cache = r.headers.get("cache-control", "")
    assert "max-age=300" in cache
    assert "public" in cache


def test_catalog_list_no_public_long_cache():
    r = client.get("/api/v1/catalog", headers=_HEADERS)
    assert r.status_code == 200
    cache = r.headers.get("cache-control", "")
    assert "no-store" in cache
    assert "public" not in cache or "max-age=300" not in cache
