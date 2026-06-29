"""Backend smoke (development-plan 3.8): login → catalog → order → orders list."""

import time
import uuid
from datetime import date, timedelta

from fastapi.testclient import TestClient
from scripts.seed_dev_data import DEMO_CLIENT_ID

from app.main import app
from app.tests.catalog_helpers import first_in_stock_line

client = TestClient(app)


def test_smoke_critical_path_under_60s():
    started = time.perf_counter()
    request_id = str(uuid.uuid4())
    headers = {"X-Request-ID": request_id}

    login = client.post(
        "/api/v1/auth/login",
        json={"username": "demo", "password": "SvaDemo_2026!"},
        headers=headers,
    )
    assert login.status_code == 200, login.text
    token = login.json()["access_token"]
    auth = {**headers, "Authorization": f"Bearer {token}"}

    me = client.get("/api/v1/me", headers=auth)
    assert me.status_code == 200

    catalog = client.get("/api/v1/catalog", headers=headers)
    assert catalog.status_code == 200
    catalog_body = catalog.json()
    catalog_items = (
        catalog_body["items"]
        if isinstance(catalog_body, dict)
        else catalog_body
    )
    assert len(catalog_items) >= 1

    transit = client.get("/api/v1/catalog/transit", headers=auth)
    assert transit.status_code == 200

    line = first_in_stock_line(client, auth)
    order = client.post(
        "/api/v1/orders",
        json={
            "client_id": DEMO_CLIENT_ID,
            "delivery_date": (date.today() + timedelta(days=4)).isoformat(),
            "delivery_slot": "first_half",
            "delivery_address": "г. Москва, Складской проезд, 12, стр. 3",
            "items": [
                {
                    "link_id": line["link_id"],
                    "quantity": 3,
                    "price_rub": float(line["price_rub"]),
                }
            ],
        },
        headers=auth,
    )
    assert order.status_code == 201, order.text
    order_id = order.json()["id"]

    listed = client.get("/api/v1/orders", headers=auth)
    assert listed.status_code == 200
    assert any(o["id"] == order_id for o in listed.json())

    contact = client.get(
        f"/api/v1/orders/{order_id}/manager-contact", headers=auth
    )
    assert contact.status_code == 200

    elapsed = time.perf_counter() - started
    assert elapsed < 60.0, f"smoke took {elapsed:.1f}s"
