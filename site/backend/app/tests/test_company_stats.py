import uuid

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)
_HEADERS = {"X-Request-ID": str(uuid.uuid4())}


def test_company_stats_public():
    res = client.get("/api/v1/meta/company/stats", headers=_HEADERS)
    assert res.status_code == 200
    body = res.json()
    for key in (
        "products_in_stock",
        "products_in_transit",
        "categories_count",
        "countries_count",
        "suppliers_count",
        "sku_positions_in_stock",
    ):
        assert key in body
        assert isinstance(body[key], int)
        assert body[key] >= 0
