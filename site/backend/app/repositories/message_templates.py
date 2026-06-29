from __future__ import annotations

from sqlalchemy import text
from sqlalchemy.orm import Session


class MessageTemplatesRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def list_all(self) -> list[dict]:
        rows = self._db.execute(
            text(
                """
                SELECT id, title, body FROM admin_message_templates
                ORDER BY id
                """
            ),
        ).mappings().all()
        return [dict(r) for r in rows]

    def get(self, template_id: str) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT id, title, body FROM admin_message_templates
                WHERE id = :id
                """
            ),
            {"id": template_id},
        ).mappings().first()
        return dict(row) if row else None
