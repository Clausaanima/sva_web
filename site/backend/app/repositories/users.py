from __future__ import annotations

from uuid import UUID

from sqlalchemy import text
from sqlalchemy.orm import Session

ROLE_MAP = {
    "buyer": "Buyer",
    "manager": "SalesManager",
    "owner": "BusinessOwner",
    "decorator": "Decorator",
}


def _map_role(role_in_client: str | None) -> str:
    if not role_in_client:
        return "Buyer"
    return ROLE_MAP.get(role_in_client.lower(), "Buyer")


class UsersRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def get_by_username(self, username: str) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT id, username, password_hash, full_name, is_approved,
                       is_staff, password_set_at, session_version
                FROM users WHERE username = :username
                """
            ),
            {"username": username},
        ).mappings().first()
        return dict(row) if row else None

    def get_auth_row(self, user_id: UUID) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT u.id, u.username, u.is_approved, u.is_staff,
                       (SELECT COUNT(*)::int FROM user_client_links ucl
                        WHERE ucl.user_id = u.id) AS client_link_count
                FROM users u
                WHERE u.id = :id
                """
            ),
            {"id": str(user_id)},
        ).mappings().first()
        return dict(row) if row else None

    def bump_session_version(self, user_id: UUID) -> int:
        row = self._db.execute(
            text(
                """
                UPDATE users
                SET session_version = session_version + 1, updated_at = NOW()
                WHERE id = :id
                RETURNING session_version
                """
            ),
            {"id": str(user_id)},
        ).mappings().first()
        return int(row["session_version"]) if row else 0

    def set_password_hash(self, user_id: UUID, password_hash: str) -> None:
        self._db.execute(
            text(
                """
                UPDATE users
                SET password_hash = :pw, password_set_at = NOW(), updated_at = NOW()
                WHERE id = :id
                """
            ),
            {"id": str(user_id), "pw": password_hash},
        )

    def get_by_id(self, user_id: UUID) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT id, username, full_name, email, phone, is_approved,
                       is_staff, password_set_at, session_version
                FROM users WHERE id = :id
                """
            ),
            {"id": str(user_id)},
        ).mappings().first()
        return dict(row) if row else None

    def update_profile(self, user_id: UUID, fields: dict[str, str | None]) -> None:
        allowed = ("full_name", "email", "phone")
        parts: list[str] = []
        params: dict[str, str | None] = {"id": str(user_id)}
        for key in allowed:
            if key not in fields:
                continue
            parts.append(f"{key} = :{key}")
            params[key] = fields[key]
        if not parts:
            return
        sql = f"UPDATE users SET {', '.join(parts)}, updated_at = NOW() WHERE id = :id"
        self._db.execute(text(sql), params)

    def get_default_client_id(self, user_id: UUID) -> UUID | None:
        row = self._db.execute(
            text(
                """
                SELECT client_id FROM user_client_links
                WHERE user_id = :uid AND is_default
                LIMIT 1
                """
            ),
            {"uid": str(user_id)},
        ).scalar()
        return UUID(str(row)) if row else None

    def set_default_client(self, user_id: UUID, client_id: UUID) -> bool:
        if not self.user_has_client(user_id, client_id):
            return False
        self._db.execute(
            text(
                "UPDATE user_client_links SET is_default = false WHERE user_id = :uid"
            ),
            {"uid": str(user_id)},
        )
        self._db.execute(
            text(
                """
                UPDATE user_client_links SET is_default = true
                WHERE user_id = :uid AND client_id = :cid
                """
            ),
            {"uid": str(user_id), "cid": str(client_id)},
        )
        return True

    def user_has_client(self, user_id: UUID, client_id: UUID) -> bool:
        found = self._db.execute(
            text(
                """
                SELECT 1 FROM user_client_links
                WHERE user_id = :uid AND client_id = :cid
                """
            ),
            {"uid": str(user_id), "cid": str(client_id)},
        ).scalar()
        return bool(found)

    def get_manager_for_user(self, user_id: UUID) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT m.id, m.full_name, m.phone, m.email, m.social_link
                FROM managers m
                JOIN user_manager_links uml ON uml.manager_id = m.id
                WHERE uml.user_id = :uid AND m.is_active
                ORDER BY uml.is_default DESC, m.full_name
                LIMIT 1
                """
            ),
            {"uid": str(user_id)},
        ).mappings().first()
        return dict(row) if row else None

    def list_roles_for_user(self, user_id: UUID) -> list[str]:
        rows = self._db.execute(
            text(
                """
                SELECT DISTINCT role_in_client
                FROM user_client_links
                WHERE user_id = :uid
                """
            ),
            {"uid": str(user_id)},
        ).scalars().all()
        roles = {_map_role(r) for r in rows}
        return sorted(roles) if roles else ["Buyer"]

    def list_clients_for_user(self, user_id: UUID) -> list[dict]:
        rows = self._db.execute(
            text(
                """
                SELECT
                    c.id,
                    c.external_id_1c,
                    c.name,
                    c.client_type,
                    c.inn,
                    ucl.is_default,
                    COALESCE(
                        NULLIF(TRIM(c.actual_address), ''),
                        NULLIF(TRIM(c.legal_address), '')
                    ) AS delivery_address
                FROM clients c
                JOIN user_client_links ucl ON ucl.client_id = c.id
                WHERE ucl.user_id = :uid AND c.is_active
                ORDER BY ucl.is_default DESC, c.name
                """
            ),
            {"uid": str(user_id)},
        ).mappings().all()
        return [dict(r) for r in rows]

    def list_client_ids(self, user_id: UUID) -> list[UUID]:
        rows = self._db.execute(
            text(
                """
                SELECT client_id FROM user_client_links WHERE user_id = :uid
                """
            ),
            {"uid": str(user_id)},
        ).scalars().all()
        return [UUID(str(r)) for r in rows]
