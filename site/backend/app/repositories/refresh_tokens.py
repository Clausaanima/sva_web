from __future__ import annotations

from datetime import datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.orm import Session


class RefreshTokensRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def store(self, user_id: UUID, jti: UUID, expires_at: datetime) -> None:
        self._db.execute(
            text(
                """
                INSERT INTO refresh_tokens (user_id, token_jti, expires_at)
                VALUES (:uid, :jti, :exp)
                ON CONFLICT (token_jti) DO UPDATE SET
                    expires_at = EXCLUDED.expires_at,
                    revoked_at = NULL
                """
            ),
            {"uid": str(user_id), "jti": str(jti), "exp": expires_at},
        )

    def get_active(self, jti: UUID) -> dict | None:
        """Только для чтения (без ротации). Используй revoke_and_get для refresh-флоу."""
        row = self._db.execute(
            text(
                """
                SELECT user_id, token_jti, expires_at, revoked_at
                FROM refresh_tokens
                WHERE token_jti = :jti
                """
            ),
            {"jti": str(jti)},
        ).mappings().first()
        if not row or row["revoked_at"] is not None:
            return None
        return dict(row)

    def revoke_and_get(self, jti: UUID) -> dict | None:
        """Атомарный revoke+read (H3-4): UPDATE...RETURNING — защита от параллельного refresh.

        Если возвращает None — токен уже отозван (параллельный запрос успел первым) → 401.
        """
        row = self._db.execute(
            text(
                """
                UPDATE refresh_tokens
                SET revoked_at = NOW()
                WHERE token_jti = :jti AND revoked_at IS NULL
                RETURNING user_id, token_jti, expires_at
                """
            ),
            {"jti": str(jti)},
        ).mappings().first()
        return dict(row) if row else None

    def revoke(self, jti: UUID) -> None:
        self._db.execute(
            text(
                """
                UPDATE refresh_tokens SET revoked_at = NOW()
                WHERE token_jti = :jti AND revoked_at IS NULL
                """
            ),
            {"jti": str(jti)},
        )

    def revoke_all_for_user(self, user_id: UUID) -> None:
        self._db.execute(
            text(
                """
                UPDATE refresh_tokens SET revoked_at = NOW()
                WHERE user_id = :uid AND revoked_at IS NULL
                """
            ),
            {"uid": str(user_id)},
        )
