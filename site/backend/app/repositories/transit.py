from __future__ import annotations

from uuid import UUID

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.domain.transit_shipments import merge_same_day_shipments

_BOOKED_LATERAL = """
LEFT JOIN LATERAL (
    SELECT COALESCE(SUM(oi.quantity), 0)::int AS booked_qty
    FROM order_items oi
    JOIN orders o ON o.id = oi.order_id
    WHERE oi.transit_id = pt.id
      AND oi.is_preorder = true
      AND o.status NOT IN ('canceled', 'rejected', 'draft')
) booked ON true
"""

_AVAILABLE_QTY = """
CASE
    WHEN pt.max_preorder_quantity IS NOT NULL THEN LEAST(
        GREATEST(0, pt.transit_quantity - COALESCE(booked.booked_qty, 0)),
        pt.max_preorder_quantity
    )
    ELSE GREATEST(0, pt.transit_quantity - COALESCE(booked.booked_qty, 0))
END
"""


class TransitRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def list_available(self) -> list[dict]:
        rows = self._db.execute(
            text(
                f"""
                SELECT
                    pt.link_id,
                    pt.id AS transit_id,
                    pt.expected_arrival_date,
                    pt.max_preorder_quantity,
                    pt.price_rub,
                    ({_AVAILABLE_QTY})::int AS available_quantity,
                    p.id AS product_id,
                    p.name AS product_name
                FROM product_transit pt
                {_BOOKED_LATERAL}
                JOIN product_characteristic_links pcl
                    ON pcl.id = pt.link_id AND pcl.is_active
                JOIN products p ON p.id = pcl.product_id AND p.is_active
                WHERE pt.is_available_for_preorder
                  AND ({_AVAILABLE_QTY}) > 0
                  AND NOT EXISTS (
                      SELECT 1 FROM product_stocks ps
                      WHERE ps.link_id = pt.link_id
                        AND ps.stock_quantity > 0
                  )
                ORDER BY pt.expected_arrival_date, p.name
                """
            ),
        ).mappings().all()
        return [dict(r) for r in rows]

    def shipments_by_links(self, link_ids: list[UUID]) -> dict[str, list[dict]]:
        if not link_ids:
            return {}
        rows = self._db.execute(
            text(
                f"""
                SELECT
                    pt.link_id::text AS link_id,
                    pt.id AS transit_id,
                    pt.expected_arrival_date,
                    pt.price_rub::float AS price_rub,
                    pt.max_preorder_quantity,
                    ({_AVAILABLE_QTY})::int AS available_quantity
                FROM product_transit pt
                {_BOOKED_LATERAL}
                WHERE pt.link_id = ANY(CAST(:link_ids AS uuid[]))
                  AND pt.is_available_for_preorder
                ORDER BY pt.link_id, pt.expected_arrival_date
                """
            ),
            {"link_ids": [str(lid) for lid in link_ids]},
        ).mappings().all()
        out: dict[str, list[dict]] = {}
        for row in rows:
            lid = str(row["link_id"])
            if int(row["available_quantity"]) <= 0:
                continue
            out.setdefault(lid, []).append(dict(row))
        return {lid: merge_same_day_shipments(rows) for lid, rows in out.items()}

    def get_by_id(self, transit_id: UUID) -> dict | None:
        row = self._db.execute(
            text(
                f"""
                SELECT
                    pt.id AS transit_id,
                    pt.link_id,
                    pt.max_preorder_quantity,
                    pt.is_available_for_preorder,
                    pt.price_rub::float AS price_rub,
                    pt.expected_arrival_date,
                    ({_AVAILABLE_QTY})::int AS available_quantity
                FROM product_transit pt
                {_BOOKED_LATERAL}
                WHERE pt.id = :tid AND pt.is_available_for_preorder
                """
            ),
            {"tid": str(transit_id)},
        ).mappings().first()
        return dict(row) if row else None

    def get_for_link(self, link_id: UUID) -> dict | None:
        row = self._db.execute(
            text(
                f"""
                SELECT
                    pt.id AS transit_id,
                    pt.max_preorder_quantity,
                    pt.is_available_for_preorder,
                    pt.price_rub::float AS price_rub,
                    ({_AVAILABLE_QTY})::int AS available_quantity
                FROM product_transit pt
                {_BOOKED_LATERAL}
                WHERE pt.link_id = :lid AND pt.is_available_for_preorder
                  AND ({_AVAILABLE_QTY}) > 0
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
                f"""
                SELECT DISTINCT pt.link_id::text
                FROM product_transit pt
                {_BOOKED_LATERAL}
                JOIN product_characteristic_links pcl ON pcl.id = pt.link_id
                JOIN products p ON p.id = pcl.product_id AND p.is_active
                WHERE pt.is_available_for_preorder
                  AND ({_AVAILABLE_QTY}) > 0
                  AND NOT EXISTS (
                      SELECT 1 FROM product_stocks ps
                      WHERE ps.link_id = pt.link_id
                        AND ps.stock_quantity > 0
                  )
                """
            ),
        ).scalars().all()
        return set(rows)
