import uuid

import bcrypt
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.core.database import get_admin_session_factory
from app.main import app

client = TestClient(app)
_HEADERS = {"X-Request-ID": str(uuid.uuid4())}


def _staff_headers() -> dict:
    r = client.post(
        "/api/v1/auth/login",
        json={"username": "staff", "password": "SvaStaff_2026!"},
        headers=_HEADERS,
    )
    if r.status_code != 200:
        pytest.skip("staff user not seeded")
    token = r.json()["access_token"]
    return {**_HEADERS, "Authorization": f"Bearer {token}"}


def _create_pending_user(username: str) -> str:
    pw = bcrypt.hashpw(b"Placeholder_2026!", bcrypt.gensalt()).decode()
    uid = str(uuid.uuid4())
    factory = get_admin_session_factory()
    with factory() as session:
        session.execute(
            text(
                """
                INSERT INTO users (id, username, password_hash, is_approved, password_set_at)
                VALUES (:id, :u, :pw, true, NULL)
                """
            ),
            {"id": uid, "u": username, "pw": pw},
        )
        free = session.execute(
            text(
                """
                SELECT c.id
                FROM clients c
                WHERE c.is_active
                  AND NOT EXISTS (
                    SELECT 1 FROM user_client_links ucl
                    JOIN users u ON u.id = ucl.user_id AND u.is_staff = false
                    WHERE ucl.client_id = c.id
                  )
                LIMIT 1
                """
            ),
        ).mappings().first()
        if free:
            session.execute(
                text(
                    """
                    INSERT INTO user_client_links (user_id, client_id, is_default, role_in_client)
                    VALUES (:uid, :cid, true, 'buyer')
                    """
                ),
                {"uid": uid, "cid": str(free["id"])},
            )
        else:
            cid = str(uuid.uuid4())
            ext = f"test-only-{uuid.uuid4().hex[:10]}"
            session.execute(
                text(
                    """
                    INSERT INTO clients (id, external_id_1c, name, client_type, is_active)
                    VALUES (:id, :ext, :name, 'ИП', true)
                    """
                ),
                {"id": cid, "ext": ext, "name": f"Test client {ext}"},
            )
            session.execute(
                text(
                    """
                    INSERT INTO user_client_links (user_id, client_id, is_default, role_in_client)
                    VALUES (:uid, :cid, true, 'buyer')
                    """
                ),
                {"uid": uid, "cid": cid},
            )
        session.commit()
    return uid


def test_staff_login_and_admin_list():
    h = _staff_headers()
    r = client.get("/api/v1/admin/users", headers=h)
    assert r.status_code == 200
    assert isinstance(r.json(), list)


def test_access_code_preview_activate_flow():
    uname = f"testuser_{uuid.uuid4().hex[:8]}"
    uid = _create_pending_user(uname)
    h = _staff_headers()
    issue = client.post(
        f"/api/v1/admin/users/{uid}/access-code",
        json={"purpose": "first_access"},
        headers=h,
    )
    assert issue.status_code == 200, issue.text
    code = issue.json()["access_code"]

    prev = client.post(
        "/api/v1/auth/access-code/preview",
        json={"code": code},
        headers=_HEADERS,
    )
    assert prev.status_code == 200
    body = prev.json()
    assert body["username"] == uname
    assert body["purpose"] == "first_access"
    assert isinstance(body.get("clients"), list)
    assert len(body["clients"]) >= 1

    act = client.post(
        "/api/v1/auth/access-code/activate",
        json={"code": code, "password": "NewPass_2026!"},
        headers=_HEADERS,
    )
    assert act.status_code == 200
    assert act.json()["access_token"]

    bad_login = client.post(
        "/api/v1/auth/login",
        json={"username": uname, "password": "wrong"},
        headers=_HEADERS,
    )
    assert bad_login.status_code == 401

    ok_login = client.post(
        "/api/v1/auth/login",
        json={"username": uname, "password": "NewPass_2026!"},
        headers=_HEADERS,
    )
    assert ok_login.status_code == 200


def test_cannot_link_client_already_owned_by_another_user():
    h = _staff_headers()
    factory = get_admin_session_factory()
    with factory() as session:
        row = session.execute(
            text(
                """
                SELECT ucl.client_id, ucl.user_id
                FROM user_client_links ucl
                JOIN users u ON u.id = ucl.user_id AND u.is_staff = false
                LIMIT 1
                """
            ),
        ).mappings().first()
    if not row:
        pytest.skip("no seeded client link")
    other_uid = str(uuid.uuid4())
    other_uname = f"other_{uuid.uuid4().hex[:8]}"
    pw = bcrypt.hashpw(b"Placeholder_2026!", bcrypt.gensalt()).decode()
    with factory() as session:
        session.execute(
            text(
                """
                INSERT INTO users (id, username, password_hash, is_approved, password_set_at)
                VALUES (:id, :u, :pw, true, NULL)
                """
            ),
            {"id": other_uid, "u": other_uname, "pw": pw},
        )
        session.commit()
    link = client.post(
        f"/api/v1/admin/users/{other_uid}/clients",
        json={"client_id": str(row["client_id"]), "is_default": True},
        headers=h,
    )
    assert link.status_code == 409
    assert link.json().get("subcode") == "CLIENT_ALREADY_LINKED"


def test_login_password_not_set_before_activate():
    uname = f"pending_{uuid.uuid4().hex[:8]}"
    _create_pending_user(uname)
    r = client.post(
        "/api/v1/auth/login",
        json={"username": uname, "password": "Placeholder_2026!"},
        headers=_HEADERS,
    )
    assert r.status_code == 401
    assert r.json().get("subcode") == "PASSWORD_NOT_SET"
