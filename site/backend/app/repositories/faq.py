from __future__ import annotations

from sqlalchemy import text
from sqlalchemy.orm import Session

_CATEGORY_ORDER = (
    "access",
    "catalog",
    "orders",
    "payment",
    "support",
)

_CATEGORY_TITLES = {
    "access": "Доступ в кабинет",
    "catalog": "Каталог и товары",
    "orders": "Заказы и доставка",
    "payment": "Оплата и документы",
    "support": "Поддержка",
}


class FaqRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def list_active(self) -> list[dict]:
        rows = self._db.execute(
            text(
                """
                SELECT id, category, question, answer, sort_order
                FROM faq
                WHERE is_active
                ORDER BY category, sort_order, question
                """
            ),
        ).mappings().all()
        return [dict(r) for r in rows]

    @staticmethod
    def category_title(category_id: str) -> str:
        return _CATEGORY_TITLES.get(category_id, category_id)

    @staticmethod
    def category_sort_key(category_id: str) -> tuple[int, str]:
        try:
            idx = _CATEGORY_ORDER.index(category_id)
        except ValueError:
            idx = len(_CATEGORY_ORDER)
        return (idx, category_id)
