from __future__ import annotations

from uuid import UUID

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.repositories.client_scope import orders_client_filter_sql, scope_user_param


class PurchaseStatsRepository:
    def __init__(self, db: Session, *, user_id: UUID) -> None:
        self._db = db
        self._user_id = user_id

    def get_summary(self) -> dict:
        client_filter = orders_client_filter_sql(order_alias="o")
        row = self._db.execute(
            text(
                f"""
                SELECT
                    COUNT(DISTINCT o.id) AS order_count,
                    COALESCE(SUM(o.final_amount_rub), 0) AS total_amount_rub,
                    COALESCE(SUM(oi.quantity), 0) AS total_packs,
                    MAX(o.created_at) AS last_order_at,
                    COUNT(DISTINCT o.id) FILTER (
                        WHERE o.created_at >= NOW() - INTERVAL '90 days'
                    ) AS orders_last_90_days
                FROM orders o
                JOIN order_items oi ON oi.order_id = o.id
                WHERE o.status NOT IN ('draft', 'canceled')
                  AND {client_filter}
                """
            ),
            scope_user_param(self._user_id),
        ).mappings().first()
        return dict(row) if row else {}

    def top_products(self, *, limit: int = 6) -> list[dict]:
        client_filter = orders_client_filter_sql(order_alias="o")
        rows = self._db.execute(
            text(
                f"""
                SELECT
                    p.name AS product_name,
                    ch.name AS characteristic_name,
                    ch.growth_cm,
                    ch.size,
                    SUM(oi.quantity)::int AS total_quantity,
                    SUM(oi.total_rub)::float AS total_rub,
                    COUNT(DISTINCT o.id)::int AS order_count
                FROM order_items oi
                JOIN orders o ON o.id = oi.order_id
                JOIN product_characteristic_links pcl ON pcl.id = oi.link_id
                JOIN products p ON p.id = pcl.product_id
                JOIN characteristics ch ON ch.id = pcl.characteristic_id
                WHERE o.status NOT IN ('draft', 'canceled')
                  AND {client_filter}
                GROUP BY p.id, p.name, ch.name, ch.growth_cm, ch.size
                ORDER BY total_quantity DESC, total_rub DESC
                LIMIT :lim
                """
            ),
            {**scope_user_param(self._user_id), "lim": limit},
        ).mappings().all()
        return [dict(r) for r in rows]
