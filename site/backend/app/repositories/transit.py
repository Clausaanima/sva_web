from __future__ import annotations

from uuid import UUID

from sqlalchemy import text
from sqlalchemy.orm import Session


class TransitRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def list_available(self) -> list[dict]:
        rows = self._db.execute(
            text(
                """
                SELECT
                    pt.link_id,
                    pt.id AS transit_id,
                    pt.expected_arrival_date,
                    pt.supplier_name,
                    pt.max_preorder_quantity,
                    pt.price_rub,
                    p.id AS product_id,
                    p.name AS product_name
                FROM product_transit pt
                JOIN product_characteristic_links pcl
                    ON pcl.id = pt.link_id AND pcl.is_active
                JOIN products p ON p.id = pcl.product_id AND p.is_active
                WHERE pt.is_available_for_preorder
                ORDER BY pt.expected_arrival_date, p.name
                """
            ),
        ).mappings().all()
        return [dict(r) for r in rows]

    def get_for_link(self, link_id: UUID) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT
                    pt.id AS transit_id,
                    pt.link_id,
                    pt.max_preorder_quantity,
                    pt.is_available_for_preorder,
                    pt.price_rub
                FROM product_transit pt
                WHERE pt.link_id = :lid AND pt.is_available_for_preorder
                ORDER BY pt.expected_arrival_date
                LIMIT 1
                """
            ),
            {"lid": str(link_id)},
        ).mappings().first()
        return dict(row) if row else None

    def link_ids_in_transit(self) -> set[str]:
        rows = self._db.execute(
            text(
                """
                SELECT DISTINCT pt.link_id::text
                FROM product_transit pt
                JOIN product_characteristic_links pcl ON pcl.id = pt.link_id
                JOIN products p ON p.id = pcl.product_id AND p.is_active
                WHERE pt.is_available_for_preorder
                """
            ),
        ).scalars().all()
        return set(rows)
