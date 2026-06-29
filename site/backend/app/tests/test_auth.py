import uuid

import bcrypt
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.api.dependencies.auth import require_approved_user
from app.api.exceptions import ApiException
from app.core.database import get_admin_session_factory
from app.main import app
from app.services.auth_service import AuthService

client = TestClient(app)

_HEADERS = {"X-Request-ID": str(uuid.uuid4())}


def _login(username: str = "demo", password: str = "SvaDemo_2026!") -> dict:
    r = client.post(
        "/api/v1/auth/login",
        json={"username": username, "password": password},
        headers=_HEADERS,
    )
    assert r.status_code == 200, r.text
    return r.json()


def test_login_and_me():
    tokens = _login()
    r = client.get(
        "/api/v1/me",
        headers={**_HEADERS, "Authorization": f"Bearer {tokens['access_token']}"},
    )
    assert r.status_code == 200
    body = r.json()
    assert body["full_name"]
    assert body["roles"]


def test_login_invalid_password_401():
    r = client.post(
        "/api/v1/auth/login",
        json={"username": "demo", "password": "wrong"},
        headers=_HEADERS,
    )
    assert r.status_code == 401
    assert r.json()["error_code"] == "AUTH_ERROR"


def test_invalid_token_401():
    r = client.get(
        "/api/v1/me",
        headers={**_HEADERS, "Authorization": "Bearer invalid.token.here"},
    )
    assert r.status_code == 401
    assert r.json()["subcode"] == "TOKEN_INVALID"


def test_refresh_extends_session():
    tokens = _login()
    r = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": tokens["refresh_token"]},
        headers=_HEADERS,
    )
    assert r.status_code == 200
    new_tokens = r.json()
    assert new_tokens["access_token"] != tokens["access_token"]
    r2 = client.get(
        "/api/v1/me",
        headers={**_HEADERS, "Authorization": f"Bearer {new_tokens['access_token']}"},
    )
    assert r2.status_code == 200


def test_logout_revokes_refresh():
    tokens = _login()
    client.post(
        "/api/v1/auth/logout",
        json={
            "refresh_token": tokens["refresh_token"],
            "access_token": tokens["access_token"],
        },
        headers=_HEADERS,
    )
    r = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": tokens["refresh_token"]},
        headers=_HEADERS,
    )
    assert r.status_code == 401


def test_logout_invalidates_access_token_immediately():
    tokens = _login()
    access = tokens["access_token"]
    client.post(
        "/api/v1/auth/logout",
        json={
            "refresh_token": tokens["refresh_token"],
            "access_token": access,
        },
        headers=_HEADERS,
    )
    r = client.get(
        "/api/v1/me",
        headers={**_HEADERS, "Authorization": f"Bearer {access}"},
    )
    assert r.status_code == 401
    assert r.json().get("subcode") == "TOKEN_REVOKED"


def test_clients_for_demo_user():
    tokens = _login()
    r = client.get(
        "/api/v1/clients",
        headers={**_HEADERS, "Authorization": f"Bearer {tokens['access_token']}"},
    )
    assert r.status_code == 200
    clients_list = r.json()
    assert len(clients_list) >= 1
    assert clients_list[0]["external_id_1c"] == "seed-client-demo"


def test_unapproved_user_forbidden():
    pw_hash = bcrypt.hashpw(b"Pending_2026!", bcrypt.gensalt()).decode()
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

    tokens = _login("pending_user", "Pending_2026!")
    db = get_admin_session_factory()()
    try:
        user = AuthService(db).resolve_user(tokens["access_token"])
        with pytest.raises(ApiException) as raised:
            require_approved_user(user)
        assert raised.value.status_code == 403
        assert raised.value.subcode == "USER_NOT_APPROVED"
    finally:
        db.close()
