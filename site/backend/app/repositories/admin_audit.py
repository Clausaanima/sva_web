from __future__ import annotations

import json
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.orm import Session


class AdminAuditRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def log(
        self,
        actor_staff_id: UUID | None,
        action: str,
        target_user_id: UUID | None = None,
        meta: dict | None = None,
    ) -> None:
        self._db.execute(
            text(
                """
                INSERT INTO admin_audit_log (
                    actor_staff_id, action, target_user_id, meta
                )
                VALUES (:actor, :action, :target, CAST(:meta AS jsonb))
                """
            ),
            {
                "actor": str(actor_staff_id) if actor_staff_id else None,
                "action": action,
                "target": str(target_user_id) if target_user_id else None,
                "meta": json.dumps(meta or {}),
            },
        )

    def list_for_user(self, user_id: UUID, limit: int = 50) -> list[dict]:
        rows = self._db.execute(
            text(
                """
                SELECT a.action, a.meta, a.created_at,
                       u.username AS actor_username
                FROM admin_audit_log a
                LEFT JOIN users u ON u.id = a.actor_staff_id
                WHERE a.target_user_id = :uid
                ORDER BY a.created_at DESC
                LIMIT :lim
                """
            ),
            {"uid": str(user_id), "lim": limit},
        ).mappings().all()
        return [dict(r) for r in rows]

    def list_content_recent(self, limit: int = 5) -> list[dict]:
        rows = self._db.execute(
            text(
                """
                SELECT a.action, a.meta, a.created_at,
                       u.username AS actor_username
                FROM admin_audit_log a
                LEFT JOIN users u ON u.id = a.actor_staff_id
                WHERE a.action LIKE 'content.%'
                ORDER BY a.created_at DESC
                LIMIT :lim
                """
            ),
            {"lim": limit},
        ).mappings().all()
        out: list[dict] = []
        for row in rows:
            meta = row["meta"]
            if isinstance(meta, str):
                meta = json.loads(meta)
            elif meta is None:
                meta = {}
            out.append(
                {
                    "action": row["action"],
                    "actor_username": row["actor_username"] or "—",
                    "target_label": meta.get("label", ""),
                    "created_at": row["created_at"],
                },
            )
        return out
