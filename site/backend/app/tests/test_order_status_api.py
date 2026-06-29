"""API integration: status PATCH aligns with policy envelope."""
from __future__ import annotations

import uuid

import pytest
from fastapi.testclient import TestClient
from scripts.seed_dev_data import DEMO_CLIENT_ID, DEMO_USER_ID
from sqlalchemy import text

from app.core.database import get_admin_session_factory
from app.main import app

client = TestClient(app)
_HEADERS = {"X-Request-ID": str(uuid.uuid4())}


def _auth_headers() -> dict:
    r = client.post(
        "/api/v1/auth/login",
        json={"username": "demo", "password": "SvaDemo_2026!"},
        headers=_HEADERS,
    )
    assert r.status_code == 200, r.text
    token = r.json()["access_token"]
    return {**_HEADERS, "Authorization": f"Bearer {token}"}


def _insert_draft_order() -> str:
    order_id = str(uuid.uuid4())
    factory = get_admin_session_factory()
    with factory() as db:
        db.execute(
            text(
                """
                INSERT INTO orders (
                    id, user_id, client_id, status, order_type,
                    total_amount_rub, delivery_date, delivery_slot
                )
                VALUES (
                    :id, :uid, :cid, 'draft', 'regular',
                    100.00, CURRENT_DATE + 3, 'first_half'
                )
                """
            ),
            {
                "id": order_id,
                "uid": DEMO_USER_ID,
                "cid": DEMO_CLIENT_ID,
            },
        )
        db.commit()
    return order_id


@pytest.mark.integration
def test_draft_to_canceled_allowed():
    headers = _auth_headers()
    order_id = _insert_draft_order()
    r = client.patch(
        f"/api/v1/orders/{order_id}/status",
        json={"status": "canceled"},
        headers=headers,
    )
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "canceled"


@pytest.mark.integration
def test_terminal_status_locked_via_api():
    headers = _auth_headers()
    order_id = _insert_draft_order()
    factory = get_admin_session_factory()
    with factory() as db:
        db.execute(
            text("UPDATE orders SET status = 'completed' WHERE id = :id"),
            {"id": order_id},
        )
        db.commit()
    r = client.patch(
        f"/api/v1/orders/{order_id}/status",
        json={"status": "canceled"},
        headers=headers,
    )
    assert r.status_code == 409
    body = r.json()
    assert body["error_code"] == "ORDER_STATUS_CONFLICT"
    assert body["subcode"] == "TERMINAL_STATUS_LOCKED"
