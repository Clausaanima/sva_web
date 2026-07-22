import uuid
from datetime import date, timedelta

from fastapi.testclient import TestClient
from scripts.seed_dev_data import DEMO_CLIENT_ID

from app.main import app
from app.tests.catalog_helpers import first_transit_line

client = TestClient(app)
_HEADERS = {"X-Request-ID": str(uuid.uuid4())}


def _auth_headers() -> dict:
    r = client.post(
        "/api/v1/auth/login",
        json={"username": "demo", "password": "SvaDemo_2026!"},
        headers=_HEADERS,
    )
    assert r.status_code == 200
    return {**_HEADERS, "Authorization": f"Bearer {r.json()['access_token']}"}


def test_catalog_transit_requires_auth():
    r = client.get("/api/v1/catalog/transit", headers=_HEADERS)
    assert r.status_code == 401


def test_catalog_transit_lists_items():
    r = client.get("/api/v1/catalog/transit", headers=_auth_headers())
    assert r.status_code == 200
    items = r.json()
    assert len(items) >= 1
    first = items[0]
    assert "link_id" in first
    assert "expected_arrival_date" in first


def test_in_stock_and_transit_catalogs_are_separate_scopes():
    r_stock = client.get(
        "/api/v1/catalog",
        params={"scope": "in_stock", "limit": 200},
        headers=_HEADERS,
    )
    assert r_stock.status_code == 200
    headers = _auth_headers()
    r_transit = client.get(
        "/api/v1/catalog",
        params={"scope": "transit", "limit": 200},
        headers=headers,
    )
    assert r_transit.status_code == 200
    stock_items = r_stock.json()["items"]
    transit_items = r_transit.json()["items"]
    assert len(stock_items) >= 1
    assert len(transit_items) >= 1
    assert all(i.get("in_transit") for i in transit_items)


def test_catalog_transit_sorts_by_quantity_desc():
    headers = _auth_headers()
    r = client.get(
        "/api/v1/catalog",
        params={"scope": "transit", "limit": 20, "sort": "stock_desc"},
        headers=headers,
    )
    assert r.status_code == 200
    items = r.json()["items"]
    assert len(items) >= 2
    qtys = [int(i["stock_quantity"]) for i in items]
    assert qtys == sorted(qtys, reverse=True)


def test_catalog_transit_scope_requires_auth():
    r = client.get(
        "/api/v1/catalog",
        params={"scope": "transit", "limit": 10},
        headers=_HEADERS,
    )
    assert r.status_code == 401
    assert r.json()["subcode"] == "TOKEN_MISSING"


def test_catalog_transit_facets_require_auth():
    r = client.get(
        "/api/v1/meta/catalog/filters",
        params={"scope": "transit"},
        headers=_HEADERS,
    )
    assert r.status_code == 401


def test_preorder_order_type_and_status():
    headers = _auth_headers()
    transit = first_transit_line(client, headers)
    r = client.post(
        "/api/v1/orders",
        json={
            "client_id": DEMO_CLIENT_ID,
            "delivery_date": (date.today() + timedelta(days=5)).isoformat(),
            "delivery_slot": "second_half",
            "delivery_address": "г. Москва, Складской проезд, 12, стр. 3",
            "items": [
                {
                    "link_id": transit["link_id"],
                    "quantity": 10,
                    "price_rub": float(transit["price_rub"]),
                    "is_preorder": True,
                }
            ],
        },
        headers=headers,
    )
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["order_type"] == "preorder"
    assert body["status"] == "preorder"


def test_preorder_without_transit_flag_rejected():
    headers = _auth_headers()
    transit = first_transit_line(client, headers)
    r = client.post(
        "/api/v1/orders",
        json={
            "client_id": DEMO_CLIENT_ID,
            "delivery_date": (date.today() + timedelta(days=5)).isoformat(),
            "delivery_slot": "first_half",
            "delivery_address": "г. Москва, Складской проезд, 12, стр. 3",
            "items": [
                {
                    "link_id": transit["link_id"],
                    "quantity": 5,
                    "price_rub": float(transit["price_rub"]),
                    "is_preorder": False,
                }
            ],
        },
        headers=headers,
    )
    assert r.status_code == 201
    assert r.json()["order_type"] == "regular"
