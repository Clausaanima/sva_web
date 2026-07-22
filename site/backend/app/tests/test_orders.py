import uuid
from datetime import date, timedelta

import bcrypt
from fastapi.testclient import TestClient
from scripts.seed_dev_data import DEMO_CLIENT_ID

from app.main import app
from app.tests.catalog_helpers import first_in_stock_line, first_transit_line, pack_order_quantity

client = TestClient(app)

_HEADERS = {"X-Request-ID": str(uuid.uuid4())}
_DELIVERY = (date.today() + timedelta(days=3)).isoformat()


def _auth_headers() -> dict:
    r = client.post(
        "/api/v1/auth/login",
        json={"username": "demo", "password": "SvaDemo_2026!"},
        headers=_HEADERS,
    )
    assert r.status_code == 200, r.text
    token = r.json()["access_token"]
    return {**_HEADERS, "Authorization": f"Bearer {token}"}


def _order_payload(**overrides) -> dict:
    headers = _auth_headers()
    line = first_in_stock_line(client, headers)
    qty = pack_order_quantity(line)
    body = {
        "client_id": DEMO_CLIENT_ID,
        "delivery_date": _DELIVERY,
        "delivery_slot": "first_half",
        "delivery_address": "г. Москва, Складской проезд, 12, стр. 3",
        "items": [
            {
                "link_id": line["link_id"],
                "quantity": qty,
                "price_rub": float(line["price_rub"]),
            }
        ],
    }
    body.update(overrides)
    return body


def test_create_order_sent_to_manager_with_manager_contact():
    payload = _order_payload()
    r = client.post(
        "/api/v1/orders",
        json=payload,
        headers=_auth_headers(),
    )
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["status"] == "sent_to_manager"
    assert body["order_type"] == "regular"
    assert body["delivery_slot"] == "first_half"
    item = payload["items"][0]
    assert body["final_amount_rub"] == item["quantity"] * item["price_rub"]
    mc = body["manager_contact"]
    assert mc["manager_name"]
    assert mc.get("telegram_url") or mc.get("whatsapp_url")


def test_create_order_stores_delivery_address_separately():
    payload = _order_payload(
        comment="Позвонить за час",
        delivery_address="г. Москва, Складской проезд, 12, стр. 3",
    )
    headers = _auth_headers()
    r = client.post("/api/v1/orders", json=payload, headers=headers)
    assert r.status_code == 201, r.text
    order_id = r.json()["id"]
    detail = client.get(f"/api/v1/orders/{order_id}", headers=headers)
    assert detail.status_code == 200, detail.text
    body = detail.json()
    assert body["delivery_address"] == payload["delivery_address"]
    assert body.get("comment") == "Позвонить за час"
    assert "Адрес доставки" not in (body.get("comment") or "")


def test_create_order_requires_delivery_slot():
    payload = _order_payload()
    del payload["delivery_slot"]
    r = client.post("/api/v1/orders", json=payload, headers=_auth_headers())
    assert r.status_code == 422
    assert r.json()["error_code"] == "VALIDATION_ERROR"


def test_create_express_order_today():
    payload = _order_payload(
        delivery_type="express",
        delivery_date=date.today().isoformat(),
    )
    payload.pop("delivery_slot", None)
    r = client.post(
        "/api/v1/orders",
        json=payload,
        headers=_auth_headers(),
    )
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["delivery_type"] == "express"
    assert body["delivery_slot"] is None
    assert "Экспресс" in (body.get("comment") or "")


def test_create_express_order_rejects_future_date():
    payload = _order_payload(
        delivery_type="express",
        delivery_date=_DELIVERY,
    )
    payload.pop("delivery_slot", None)
    r = client.post("/api/v1/orders", json=payload, headers=_auth_headers())
    assert r.status_code == 422
    assert r.json()["error_code"] == "VALIDATION_ERROR"


def test_create_express_order_rejects_preorder():
    headers = _auth_headers()
    line = first_transit_line(client, headers)
    payload = {
        "client_id": DEMO_CLIENT_ID,
        "delivery_type": "express",
        "delivery_date": date.today().isoformat(),
        "delivery_address": "г. Москва, Складской проезд, 12, стр. 3",
        "items": [
            {
                "link_id": line["link_id"],
                "quantity": pack_order_quantity(line),
                "price_rub": float(line["price_rub"]),
                "is_preorder": True,
            }
        ],
    }
    r = client.post("/api/v1/orders", json=payload, headers=headers)
    assert r.status_code == 422
    assert r.json()["error_code"] == "VALIDATION_ERROR"


def test_create_order_unauthorized():
    r = client.post("/api/v1/orders", json=_order_payload(), headers=_HEADERS)
    assert r.status_code == 401


def test_unapproved_user_cannot_create_order():
    pw_hash = bcrypt.hashpw(b"Pending_2026!", bcrypt.gensalt()).decode()
    from sqlalchemy import text

    from app.core.database import get_admin_session_factory

    db = get_admin_session_factory()()
    try:
        db.execute(
            text(
                """
                INSERT INTO users (id, username, password_hash, full_name, is_approved)
                VALUES (
                    'e1000099-0001-4001-8001-000000000099',
                    'pending_user', :hash, 'Pending', false
                )
                ON CONFLICT (username) DO UPDATE SET
                    password_hash = EXCLUDED.password_hash,
                    is_approved = false
                """
            ),
            {"hash": pw_hash},
        )
        db.commit()
    finally:
        db.close()

    login = client.post(
        "/api/v1/auth/login",
        json={"username": "pending_user", "password": "Pending_2026!"},
        headers=_HEADERS,
    )
    token = login.json()["access_token"]
    r = client.post(
        "/api/v1/orders",
        json=_order_payload(),
        headers={**_HEADERS, "Authorization": f"Bearer {token}"},
    )
    assert r.status_code == 403
    assert r.json()["subcode"] == "USER_NOT_APPROVED"


def test_list_and_get_order():
    headers = _auth_headers()
    created = client.post(
        "/api/v1/orders", json=_order_payload(), headers=headers
    ).json()
    r_list = client.get("/api/v1/orders", headers=headers)
    assert r_list.status_code == 200
    assert any(o["id"] == created["id"] for o in r_list.json())
    r_get = client.get(f"/api/v1/orders/{created['id']}", headers=headers)
    assert r_get.status_code == 200
    body = r_get.json()
    assert body["id"] == created["id"]
    assert len(body["items"]) >= 1
    line = body["items"][0]
    assert line["product_name"]
    assert line["quantity"] > 0
    assert line["line_total_rub"] == line["quantity"] * line["price_rub"]
    assert isinstance(body.get("status_history"), list)
    assert len(body["status_history"]) >= 1


def test_manager_contact_endpoint():
    headers = _auth_headers()
    created = client.post(
        "/api/v1/orders", json=_order_payload(), headers=headers
    ).json()
    r = client.get(
        f"/api/v1/orders/{created['id']}/manager-contact",
        headers=headers,
    )
    assert r.status_code == 200
    assert r.json()["order_id"] == created["id"]
    assert r.json()["manager_name"]


def test_status_downgrade_after_sent_to_manager_409():
    headers = _auth_headers()
    created = client.post(
        "/api/v1/orders", json=_order_payload(), headers=headers
    ).json()
    r = client.patch(
        f"/api/v1/orders/{created['id']}/status",
        json={"status": "draft"},
        headers=headers,
    )
    assert r.status_code == 409
    assert r.json()["error_code"] == "ORDER_STATUS_CONFLICT"
    assert r.json()["subcode"] == "ONEC_AUTHORITATIVE_AFTER_SENT"


def test_mixed_stock_and_preorder_items_rejected():
    headers = _auth_headers()
    stock = first_in_stock_line(client, headers)
    transit = first_transit_line(client, headers)
    r = client.post(
        "/api/v1/orders",
        json=_order_payload(
            items=[
                {
                    "link_id": stock["link_id"],
                    "quantity": pack_order_quantity(stock),
                    "price_rub": float(stock["price_rub"]),
                    "is_preorder": False,
                },
                {
                    "link_id": transit["link_id"],
                    "quantity": pack_order_quantity(transit),
                    "price_rub": float(transit["price_rub"]),
                    "is_preorder": True,
                },
            ],
        ),
        headers=_auth_headers(),
    )
    assert r.status_code == 422
    assert r.json()["subcode"] == "MIXED_ORDER_TYPES_NOT_ALLOWED"


def test_create_order_exceeds_stock_rejected():
    headers = _auth_headers()
    line = first_in_stock_line(client, headers)
    stock = int(line["stock_quantity"])
    r = client.post(
        "/api/v1/orders",
        json=_order_payload(
            items=[
                {
                    "link_id": line["link_id"],
                    "quantity": stock + pack_order_quantity(line),
                    "price_rub": float(line["price_rub"]),
                }
            ],
        ),
        headers=headers,
    )
    assert r.status_code == 422, r.text
    assert r.json()["subcode"] == "STOCK_QUANTITY_EXCEEDED"


def test_create_order_rejects_client_price_mismatch():
    headers = _auth_headers()
    line = first_in_stock_line(client, headers)
    r = client.post(
        "/api/v1/orders",
        json=_order_payload(
            items=[
                {
                    "link_id": line["link_id"],
                    "quantity": pack_order_quantity(line),
                    "price_rub": 1.0,
                }
            ],
        ),
        headers=headers,
    )
    assert r.status_code == 422, r.text
    assert r.json()["subcode"] == "PRICE_MISMATCH"


def test_create_order_rejects_non_pack_quantity():
    headers = _auth_headers()
    line = first_in_stock_line(client, headers)
    pack = pack_order_quantity(line)
    bad_qty = pack + 1 if pack > 1 else 2
    r = client.post(
        "/api/v1/orders",
        json=_order_payload(
            items=[
                {
                    "link_id": line["link_id"],
                    "quantity": bad_qty,
                    "price_rub": float(line["price_rub"]),
                }
            ],
        ),
        headers=headers,
    )
    assert r.status_code == 422, r.text
    assert r.json()["subcode"] == "PACK_QUANTITY_INVALID"


def test_idempotency_key_returns_same_order():
    headers = {**_auth_headers(), "Idempotency-Key": str(uuid.uuid4())}
    payload = _order_payload()
    r1 = client.post("/api/v1/orders", json=payload, headers=headers)
    r2 = client.post("/api/v1/orders", json=payload, headers=headers)
    assert r1.status_code == 201
    assert r2.status_code == 201
    assert r1.json()["id"] == r2.json()["id"]
