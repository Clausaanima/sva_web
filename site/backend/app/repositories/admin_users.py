from __future__ import annotations

from uuid import UUID

from sqlalchemy import text
from sqlalchemy.exc import ProgrammingError
from sqlalchemy.orm import Session


class AdminUsersRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def list_users(
        self,
        *,
        pending_activation: bool | None = None,
        approved: bool | None = None,
        q: str | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> list[dict]:
        clauses = ["u.is_staff = false"]
        params: dict = {"lim": limit, "off": offset}
        if pending_activation is True:
            clauses.append("u.is_approved = true AND u.password_set_at IS NULL")
        elif pending_activation is False:
            clauses.append("u.password_set_at IS NOT NULL")
        if approved is True:
            clauses.append("u.is_approved = true")
        elif approved is False:
            clauses.append("u.is_approved = false")
        if q:
            clauses.append(
                "(u.username ILIKE :q OR u.full_name ILIKE :q OR u.email ILIKE :q)"
            )
            params["q"] = f"%{q.strip()}%"
        where = " AND ".join(clauses)
        rows = self._db.execute(
            text(
                f"""
                SELECT
                    u.id, u.username, u.full_name, u.email, u.phone,
                    u.is_approved, u.password_set_at, u.created_at,
                    c.name AS default_client_name,
                    i.expires_at AS active_code_expires_at,
                    (
                        SELECT COUNT(*)::int FROM user_client_links ucl_c
                        WHERE ucl_c.user_id = u.id
                    ) AS client_count,
                    (
                        SELECT string_agg(
                            cl.name || CASE WHEN ucl_d.is_default THEN ' *' ELSE '' END,
                            ', ' ORDER BY ucl_d.is_default DESC, cl.name
                        )
                        FROM user_client_links ucl_d
                        JOIN clients cl ON cl.id = ucl_d.client_id
                        WHERE ucl_d.user_id = u.id
                    ) AS clients_summary
                FROM users u
                LEFT JOIN user_client_links ucl
                    ON ucl.user_id = u.id AND ucl.is_default
                LEFT JOIN clients c ON c.id = ucl.client_id
                LEFT JOIN LATERAL (
                    SELECT expires_at FROM user_invites inv
                    WHERE inv.user_id = u.id
                      AND inv.used_at IS NULL
                      AND inv.revoked_at IS NULL
                      AND inv.expires_at > NOW()
                    ORDER BY inv.created_at DESC
                    LIMIT 1
                ) i ON true
                WHERE {where}
                ORDER BY u.created_at DESC
                LIMIT :lim OFFSET :off
                """
            ),
            params,
        ).mappings().all()
        return [dict(r) for r in rows]

    def get_user_detail(self, user_id: UUID) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT
                    u.id, u.username, u.full_name, u.email, u.phone,
                    u.is_approved, u.password_set_at, u.created_at, u.updated_at
                FROM users u
                WHERE u.id = :id AND u.is_staff = false
                """
            ),
            {"id": str(user_id)},
        ).mappings().first()
        return dict(row) if row else None

    def get_by_username(self, username: str) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT id FROM users WHERE username = :u AND is_staff = false
                """
            ),
            {"u": username},
        ).mappings().first()
        return dict(row) if row else None

    def create_user(
        self,
        *,
        username: str,
        password_hash: str,
        full_name: str | None,
        email: str | None,
        phone: str | None,
        is_approved: bool,
    ) -> UUID:
        row = self._db.execute(
            text(
                """
                INSERT INTO users (
                    username, password_hash, full_name, email, phone,
                    is_approved, password_set_at
                )
                VALUES (:u, :pw, :fn, :em, :ph, :ap, NULL)
                RETURNING id
                """
            ),
            {
                "u": username,
                "pw": password_hash,
                "fn": full_name,
                "em": email,
                "ph": phone,
                "ap": is_approved,
            },
        ).scalar()
        return UUID(str(row))

    def update_user(
        self,
        user_id: UUID,
        *,
        full_name: str | None = None,
        email: str | None = None,
        phone: str | None = None,
        is_approved: bool | None = None,
    ) -> None:
        fields: list[str] = []
        params: dict = {"id": str(user_id)}
        if full_name is not None:
            fields.append("full_name = :fn")
            params["fn"] = full_name
        if email is not None:
            fields.append("email = :em")
            params["em"] = email
        if phone is not None:
            fields.append("phone = :ph")
            params["ph"] = phone
        if is_approved is not None:
            fields.append("is_approved = :ap")
            params["ap"] = is_approved
        if not fields:
            return
        fields.append("updated_at = NOW()")
        self._db.execute(
            text(f"UPDATE users SET {', '.join(fields)} WHERE id = :id"),
            params,
        )

    def set_password(self, user_id: UUID, password_hash: str) -> None:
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

    def clear_password_for_reset(self, user_id: UUID, password_hash: str) -> None:
        self._db.execute(
            text(
                """
                UPDATE users
                SET password_hash = :pw, password_set_at = NULL, updated_at = NOW()
                WHERE id = :id
                """
            ),
            {"id": str(user_id), "pw": password_hash},
        )

    def link_client(
        self,
        user_id: UUID,
        client_id: UUID,
        *,
        is_default: bool,
        role_in_client: str,
        granted_by: UUID | None,
    ) -> None:
        if is_default:
            self._db.execute(
                text(
                    "UPDATE user_client_links SET is_default = false WHERE user_id = :uid"
                ),
                {"uid": str(user_id)},
            )
        self._db.execute(
            text(
                """
                INSERT INTO user_client_links (
                    user_id, client_id, is_default, role_in_client, granted_by
                )
                VALUES (:uid, :cid, :def, :role, :by)
                ON CONFLICT (user_id, client_id) DO UPDATE SET
                    is_default = EXCLUDED.is_default,
                    role_in_client = EXCLUDED.role_in_client
                """
            ),
            {
                "uid": str(user_id),
                "cid": str(client_id),
                "def": is_default,
                "role": role_in_client,
                "by": str(granted_by) if granted_by else None,
            },
        )

    def unlink_client(self, user_id: UUID, client_id: UUID) -> bool:
        result = self._db.execute(
            text(
                """
                DELETE FROM user_client_links
                WHERE user_id = :uid AND client_id = :cid
                """
            ),
            {"uid": str(user_id), "cid": str(client_id)},
        )
        return result.rowcount > 0

    def list_client_links(self, user_id: UUID) -> list[dict]:
        rows = self._db.execute(
            text(
                """
                SELECT
                    c.id, c.external_id_1c, c.name, c.inn,
                    ucl.is_default, ucl.role_in_client
                FROM user_client_links ucl
                JOIN clients c ON c.id = ucl.client_id
                WHERE ucl.user_id = :uid
                ORDER BY ucl.is_default DESC, c.name
                """
            ),
            {"uid": str(user_id)},
        ).mappings().all()
        return [dict(r) for r in rows]

    def search_clients(self, q: str, limit: int = 20) -> list[dict]:
        return self.list_clients(q=q, limit=limit)

    def list_clients(
        self,
        *,
        q: str | None = None,
        unlinked_only: bool = False,
        limit: int = 50,
        offset: int = 0,
    ) -> list[dict]:
        clauses = ["c.is_active"]
        params: dict = {"lim": limit, "off": offset}
        if q and q.strip():
            clauses.append(
                "(c.name ILIKE :q OR c.inn ILIKE :q OR c.external_id_1c ILIKE :q)"
            )
            params["q"] = f"%{q.strip()}%"
        if unlinked_only:
            clauses.append(
                """
                NOT EXISTS (
                    SELECT 1 FROM user_client_links ucl0
                    JOIN users u0 ON u0.id = ucl0.user_id AND u0.is_staff = false
                    WHERE ucl0.client_id = c.id
                )
                """
            )
        where = " AND ".join(clauses)
        rows = self._db.execute(
            text(
                f"""
                SELECT
                    c.id,
                    c.external_id_1c,
                    c.name,
                    c.inn,
                    c.client_type,
                    (
                        SELECT COUNT(*)::int
                        FROM user_client_links ucl_c
                        JOIN users u_c ON u_c.id = ucl_c.user_id AND u_c.is_staff = false
                        WHERE ucl_c.client_id = c.id
                    ) AS user_count,
                    COALESCE(
                        (
                            SELECT string_agg(u_l.username, ', ' ORDER BY ucl_l.is_default DESC, u_l.username)
                            FROM user_client_links ucl_l
                            JOIN users u_l ON u_l.id = ucl_l.user_id AND u_l.is_staff = false
                            WHERE ucl_l.client_id = c.id
                        ),
                        ''
                    ) AS linked_usernames,
                    (
                        SELECT u_l.id
                        FROM user_client_links ucl_l
                        JOIN users u_l ON u_l.id = ucl_l.user_id AND u_l.is_staff = false
                        WHERE ucl_l.client_id = c.id
                        ORDER BY ucl_l.is_default DESC, u_l.username
                        LIMIT 1
                    ) AS linked_user_id
                FROM clients c
                WHERE {where}
                ORDER BY c.name
                LIMIT :lim OFFSET :off
                """
            ),
            params,
        ).mappings().all()
        return [dict(r) for r in rows]

    def list_client_user_links(self, client_id: UUID) -> list[dict]:
        rows = self._db.execute(
            text(
                """
                SELECT u.id AS user_id, u.username, ucl.is_default, ucl.role_in_client
                FROM user_client_links ucl
                JOIN users u ON u.id = ucl.user_id AND u.is_staff = false
                WHERE ucl.client_id = :cid
                ORDER BY ucl.is_default DESC, u.username
                """
            ),
            {"cid": str(client_id)},
        ).mappings().all()
        return [dict(r) for r in rows]

    def other_b2b_user_on_client(
        self,
        client_id: UUID,
        *,
        except_user_id: UUID | None = None,
    ) -> dict | None:
        """Another non-staff user already linked to this client (1 юрлицо → 1 логин)."""
        clauses = [
            "ucl.client_id = :cid",
            "u.is_staff = false",
        ]
        params: dict = {"cid": str(client_id)}
        if except_user_id is not None:
            clauses.append("u.id <> :except")
            params["except"] = str(except_user_id)
        row = self._db.execute(
            text(
                f"""
                SELECT u.id, u.username
                FROM user_client_links ucl
                JOIN users u ON u.id = ucl.user_id
                WHERE {" AND ".join(clauses)}
                LIMIT 1
                """
            ),
            params,
        ).mappings().first()
        return dict(row) if row else None

    def client_exists(self, client_id: UUID) -> bool:
        found = self._db.execute(
            text("SELECT 1 FROM clients WHERE id = :id AND is_active"),
            {"id": str(client_id)},
        ).scalar()
        return bool(found)

    def is_staff(self, user_id: UUID) -> bool:
        val = self._db.execute(
            text("SELECT is_staff FROM users WHERE id = :id"),
            {"id": str(user_id)},
        ).scalar()
        return bool(val)

    def get_admin_role(self, user_id: UUID) -> str | None:
        try:
            val = self._db.execute(
                text("SELECT admin_role FROM users WHERE id = :id"),
                {"id": str(user_id)},
            ).scalar()
        except ProgrammingError:
            self._db.rollback()
            return None
        return str(val) if val is not None else None

    def list_staff_users(self, *, q: str | None = None, limit: int = 50) -> list[dict]:
        clauses = ["u.is_staff = true"]
        params: dict = {"lim": limit}
        if q:
            clauses.append(
                "(u.username ILIKE :q OR u.full_name ILIKE :q OR u.email ILIKE :q)"
            )
            params["q"] = f"%{q.strip()}%"
        where = " AND ".join(clauses)
        rows = self._db.execute(
            text(
                f"""
                SELECT
                    u.id, u.username, u.full_name, u.email,
                    u.is_approved, u.admin_role, u.password_set_at, u.created_at
                FROM users u
                WHERE {where}
                ORDER BY u.username
                LIMIT :lim
                """
            ),
            params,
        ).mappings().all()
        return [dict(r) for r in rows]

    def create_staff_user(
        self,
        *,
        username: str,
        password_hash: str,
        full_name: str | None,
        email: str | None,
        admin_role: str,
    ) -> UUID:
        row = self._db.execute(
            text(
                """
                INSERT INTO users (
                    username, password_hash, full_name, email,
                    is_approved, is_staff, admin_role, password_set_at
                )
                VALUES (:u, :pw, :fn, :em, true, true, :role, NOW())
                RETURNING id
                """
            ),
            {
                "u": username,
                "pw": password_hash,
                "fn": full_name,
                "em": email,
                "role": admin_role,
            },
        ).scalar()
        return UUID(str(row))

    def update_staff_user(
        self,
        user_id: UUID,
        *,
        full_name: str | None = None,
        email: str | None = None,
        admin_role: str | None = None,
        password_hash: str | None = None,
    ) -> None:
        fields: list[str] = ["updated_at = NOW()"]
        params: dict = {"id": str(user_id)}
        if full_name is not None:
            fields.append("full_name = :fn")
            params["fn"] = full_name
        if email is not None:
            fields.append("email = :em")
            params["em"] = email
        if admin_role is not None:
            fields.append("admin_role = :role")
            params["role"] = admin_role
        if password_hash is not None:
            fields.append("password_hash = :pw")
            fields.append("password_set_at = NOW()")
            params["pw"] = password_hash
        self._db.execute(
            text(
                f"""
                UPDATE users
                SET {', '.join(fields)}
                WHERE id = :id AND is_staff = true
                """
            ),
            params,
        )

    def get_staff_user(self, user_id: UUID) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT
                    u.id, u.username, u.full_name, u.email,
                    u.is_approved, u.admin_role, u.password_set_at, u.created_at
                FROM users u
                WHERE u.id = :id AND u.is_staff = true
                """
            ),
            {"id": str(user_id)},
        ).mappings().first()
        return dict(row) if row else None
