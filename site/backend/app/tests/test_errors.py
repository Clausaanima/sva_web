import uuid

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)
_HEADERS = {"X-Request-ID": str(uuid.uuid4())}


def test_validation_error_envelope():
    r = client.post(
        "/api/v1/auth/login",
        json={"username": "demo"},
        headers=_HEADERS,
    )
    assert r.status_code == 422
    body = r.json()
    assert body["error_code"] == "VALIDATION_ERROR"
    assert body["request_id"]
    assert body["subcode"] == "PAYLOAD_SCHEMA_MISMATCH"
    assert r.headers.get("X-Request-ID") == _HEADERS["X-Request-ID"]


def test_auth_error_envelope():
    r = client.post(
        "/api/v1/auth/login",
        json={"username": "demo", "password": "wrong"},
        headers=_HEADERS,
    )
    assert r.status_code == 401
    body = r.json()
    assert body["error_code"] == "AUTH_ERROR"
    assert body["request_id"]
