"""Catalog performance indexes (phase 11.11)."""
import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.core.database import get_admin_engine
from app.main import app

client = TestClient(app)
_HEADERS = {"X-Request-ID": str(uuid.uuid4())}

_EXPECTED_INDEXES = (
    "idx_products_name_trgm",
    "idx_product_stocks_link_updated",
    "idx_product_prices_link_updated",
)


@pytest.mark.integration
def test_catalog_perf_indexes_exist():
    engine = get_admin_engine()
    with engine.connect() as conn:
        rows = conn.execute(
            text(
                """
                SELECT indexname
                FROM pg_indexes
                WHERE schemaname = 'public'
                  AND indexname = ANY(:names)
                """
            ),
            {"names": list(_EXPECTED_INDEXES)},
        ).all()
    found = {r[0] for r in rows}
    missing = set(_EXPECTED_INDEXES) - found
    assert not missing, f"Missing indexes: {missing}"


@pytest.mark.integration
def test_catalog_list_still_returns_products():
    r = client.get("/api/v1/catalog", params={"scope": "in_stock", "limit": 8}, headers=_HEADERS)
    assert r.status_code == 200
    body = r.json()
    assert len(body.get("items", [])) >= 1
