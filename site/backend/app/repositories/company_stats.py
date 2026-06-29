from __future__ import annotations

from sqlalchemy import text
from sqlalchemy.orm import Session


class CompanyStatsRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def get_snapshot(self) -> dict:
        row = self._db.execute(
            text(
                """
                WITH stock_links AS (
                    SELECT DISTINCT pcl.id AS link_id, p.id AS product_id, p.country
                    FROM products p
                    JOIN product_characteristic_links pcl
                        ON pcl.product_id = p.id AND pcl.is_active
                    JOIN characteristics ch ON ch.id = pcl.characteristic_id
                    LEFT JOIN LATERAL (
                        SELECT stock_quantity FROM product_stocks
                        WHERE link_id = pcl.id
                        ORDER BY updated_at DESC NULLS LAST
                        LIMIT 1
                    ) st ON true
                    WHERE p.is_active
                      AND COALESCE(st.stock_quantity, 0) > 0
                ),
                transit_products AS (
                    SELECT DISTINCT p.id AS product_id
                    FROM products p
                    JOIN product_transit pt ON pt.link_id IN (
                        SELECT pcl.id FROM product_characteristic_links pcl
                        WHERE pcl.product_id = p.id AND pcl.is_active
                    )
                    WHERE p.is_active
                      AND pt.is_available_for_preorder
                ),
                active_categories AS (
                    SELECT DISTINCT c.id
                    FROM categories c
                    JOIN products p ON p.category_id = c.id AND p.is_active
                    JOIN product_characteristic_links pcl
                        ON pcl.product_id = p.id AND pcl.is_active
                    LEFT JOIN LATERAL (
                        SELECT stock_quantity FROM product_stocks
                        WHERE link_id = pcl.id
                        ORDER BY updated_at DESC NULLS LAST
                        LIMIT 1
                    ) st ON true
                    WHERE c.is_active
                      AND c.name NOT ILIKE '<%'
                      AND c.name NOT ILIKE '%нет номенклатур%'
                      AND COALESCE(st.stock_quantity, 0) > 0
                )
                SELECT
                    (SELECT COUNT(DISTINCT product_id) FROM stock_links) AS products_in_stock,
                    (SELECT COUNT(*) FROM transit_products) AS products_in_transit,
                    (SELECT COUNT(*) FROM active_categories) AS categories_count,
                    (
                        SELECT COUNT(DISTINCT country)
                        FROM stock_links
                        WHERE country IS NOT NULL
                          AND TRIM(country) <> ''
                          AND country <> '—'
                    ) AS countries_count,
                    (
                        SELECT COUNT(DISTINCT pt.supplier_name)
                        FROM product_transit pt
                        WHERE pt.is_available_for_preorder
                          AND pt.supplier_name IS NOT NULL
                          AND TRIM(pt.supplier_name) <> ''
                    ) AS suppliers_count,
                    (SELECT COUNT(*) FROM stock_links) AS sku_positions_in_stock
                """
            ),
        ).mappings().first()
        return dict(row) if row else {}
