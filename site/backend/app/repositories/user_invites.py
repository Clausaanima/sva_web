from __future__ import annotations

from datetime import datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.orm import Session


class UserInvitesRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def revoke_active_for_user(self, user_id: UUID) -> None:
        self._db.execute(
            text(
                """
                UPDATE user_invites
                SET revoked_at = NOW()
                WHERE user_id = :uid
                  AND used_at IS NULL
                  AND revoked_at IS NULL
                """
            ),
            {"uid": str(user_id)},
        )

    def create(
        self,
        user_id: UUID,
        code_hash: str,
        expires_at: datetime,
        purpose: str,
        created_by: UUID | None,
    ) -> UUID:
        row = self._db.execute(
            text(
                """
                INSERT INTO user_invites (
                    user_id, code_hash, purpose, expires_at, created_by
                )
                VALUES (:uid, :hash, :purpose, :exp, :by)
                RETURNING id
                """
            ),
            {
                "uid": str(user_id),
                "hash": code_hash,
                "purpose": purpose,
                "exp": expires_at,
                "by": str(created_by) if created_by else None,
            },
        ).scalar()
        return UUID(str(row))

    def find_active_by_hash(self, code_hash: str) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT i.id, i.user_id, i.purpose, i.expires_at, i.used_at,
                       u.username, u.full_name, u.is_approved, u.is_staff,
                       (SELECT COUNT(*)::int FROM user_client_links ucl
                        WHERE ucl.user_id = u.id) AS client_link_count
                FROM user_invites i
                JOIN users u ON u.id = i.user_id
                WHERE i.code_hash = :hash
                  AND i.used_at IS NULL
                  AND i.revoked_at IS NULL
                ORDER BY i.created_at DESC
                LIMIT 1
                """
            ),
            {"hash": code_hash},
        ).mappings().first()
        return dict(row) if row else None

    def mark_used(self, invite_id: UUID) -> None:
        self._db.execute(
            text(
                """
                UPDATE user_invites SET used_at = NOW() WHERE id = :id
                """
            ),
            {"id": str(invite_id)},
        )

    def get_active_for_user(self, user_id: UUID) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT id, expires_at, purpose, created_at
                FROM user_invites
                WHERE user_id = :uid
                  AND used_at IS NULL
                  AND revoked_at IS NULL
                  AND expires_at > NOW()
                ORDER BY created_at DESC
                LIMIT 1
                """
            ),
            {"uid": str(user_id)},
        ).mappings().first()
        return dict(row) if row else None
