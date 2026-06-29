import uuid

from fastapi.testclient import TestClient
from scripts.seed_dev_data import DEMO_CLIENT2_ID, DEMO_CLIENT_ID

from app.main import app

client = TestClient(app)


def _headers() -> dict:
    r = client.post(
        "/api/v1/auth/login",
        json={"username": "demo", "password": "SvaDemo_2026!"},
        headers={"X-Request-ID": str(uuid.uuid4())},
    )
    assert r.status_code == 200, r.text
    token = r.json()["access_token"]
    return {"X-Request-ID": str(uuid.uuid4()), "Authorization": f"Bearer {token}"}


def test_me_includes_profile_fields():
    r = client.get("/api/v1/me", headers=_headers())
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["username"] == "demo"
    assert body["user_id"]
    assert body["default_client_id"] == DEMO_CLIENT_ID


def test_list_clients_multiple():
    r = client.get("/api/v1/clients", headers=_headers())
    assert r.status_code == 200, r.text
    clients = r.json()
    assert len(clients) >= 2
    ids = {c["id"] for c in clients}
    assert DEMO_CLIENT_ID in ids
    assert DEMO_CLIENT2_ID in ids
    assert sum(1 for c in clients if c.get("is_default")) == 1


def test_patch_me_updates_full_name():
    h = _headers()
    r = client.patch(
        "/api/v1/me",
        json={"full_name": "Демо Покупатель (тест)"},
        headers=h,
    )
    assert r.status_code == 200, r.text
    assert r.json()["full_name"] == "Демо Покупатель (тест)"
    client.patch(
        "/api/v1/me",
        json={"full_name": "Демо Покупатель"},
        headers=h,
    )


def test_set_default_client():
    h = _headers()
    r = client.patch(
        f"/api/v1/clients/{DEMO_CLIENT2_ID}/default",
        headers=h,
    )
    assert r.status_code == 204, r.text
    me = client.get("/api/v1/me", headers=h).json()
    assert me["default_client_id"] == DEMO_CLIENT2_ID
    client.patch(f"/api/v1/clients/{DEMO_CLIENT_ID}/default", headers=h)


def test_me_purchase_stats():
    h = _headers()
    r = client.get("/api/v1/me/stats", headers=h)
    assert r.status_code == 200, r.text
    body = r.json()
    assert "total_amount_rub" in body
    assert "order_count" in body
    assert "top_products" in body
    assert isinstance(body["top_products"], list)


def test_me_manager():
    r = client.get("/api/v1/me/manager", headers=_headers())
    assert r.status_code == 200, r.text
    assert r.json()["manager_name"]
