from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.domain.catalog_sort import catalog_order_by_sql, normalize_catalog_sort
from app.services.catalog_search import build_catalog_name_search_clause


@dataclass(frozen=True)
class CatalogFilters:
    """scope: in_stock — складской остаток > 0; transit — есть предзаказ (даже при остатке на складе)."""

    scope: str = "in_stock"
    category_id: UUID | None = None
    q: str | None = None
    color_name: str | None = None
    country: str | None = None
    price_min: float | None = None
    price_max: float | None = None
    is_hit: bool | None = None
    is_new: bool | None = None
    growth_cm_min: int | None = None
    growth_cm_max: int | None = None
    size: str | None = None
    weight_g_min: int | None = None
    weight_g_max: int | None = None
    arrival_to: date | None = None
    sort: str = "name_asc"
    limit: int = 50
    offset: int = 0


class CatalogRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def _variant_agg_cte(self) -> str:
        """Один проход по SKU вместо трёх коррелированных подзапросов на карточку."""
        return """
            variant_agg AS (
                SELECT
                    pcl.product_id,
                    COALESCE(
                        array_agg(DISTINCT ch.growth_cm ORDER BY ch.growth_cm)
                        FILTER (WHERE ch.growth_cm IS NOT NULL),
                        ARRAY[]::int[]
                    ) AS available_growths,
                    COALESCE(
                        array_agg(DISTINCT ch.size ORDER BY ch.size)
                        FILTER (WHERE ch.size IS NOT NULL AND TRIM(ch.size) <> ''),
                        ARRAY[]::text[]
                    ) AS available_sizes,
                    COALESCE(
                        array_agg(DISTINCT ch.weight_g ORDER BY ch.weight_g)
                        FILTER (WHERE ch.weight_g IS NOT NULL),
                        ARRAY[]::int[]
                    ) AS available_weights,
                    COUNT(DISTINCT pcl.id)::int AS variant_count
                FROM product_characteristic_links pcl
                JOIN products p ON p.id = pcl.product_id AND p.is_active
                JOIN characteristics ch ON ch.id = pcl.characteristic_id
                LEFT JOIN LATERAL (
                    SELECT stock_quantity FROM product_stocks
                    WHERE link_id = pcl.id
                    ORDER BY updated_at DESC NULLS LAST
                    LIMIT 1
                ) st ON true
                LEFT JOIN LATERAL (
                    SELECT 1 AS in_transit FROM product_transit pt
                    WHERE pt.link_id = pcl.id AND pt.is_available_for_preorder
                    LIMIT 1
                ) tr ON true
                WHERE pcl.is_active
                  AND (
                      (:scope = 'in_stock' AND COALESCE(st.stock_quantity, 0) > 0)
                      OR (:scope = 'transit' AND tr IS NOT NULL)
                  )
                GROUP BY pcl.product_id
            )
        """

    def _base_sql(self, *, product_id: UUID | None = None) -> tuple[str, dict]:
        sql = f"""
            WITH {self._variant_agg_cte()}
            SELECT DISTINCT ON (p.id)
                p.id,
                pcl.id AS link_id,
                p.external_id_1c,
                p.name,
                p.category_id,
                c.name AS category_name,
                p.color_name,
                p.country,
                p.description,
                p.is_hit,
                p.is_new,
                main_img.image_path AS image_url,
                COALESCE(
                    CASE
                        WHEN :scope = 'transit' THEN (
                            SELECT MIN(pt_price.price_rub)
                            FROM product_transit pt_price
                            WHERE pt_price.link_id = pcl.id
                              AND pt_price.is_available_for_preorder
                              AND pt_price.price_rub IS NOT NULL
                              AND (
                                  CAST(:arrival_to AS date) IS NULL
                                  OR pt_price.expected_arrival_date
                                      <= CAST(:arrival_to AS date)
                              )
                        )
                        ELSE NULL
                    END,
                    pr.price_rub,
                    0
                )::float AS price_rub,
                COALESCE(st.stock_quantity, 0)::int AS stock_quantity,
                CASE
                    WHEN :scope = 'transit' THEN COALESCE(product_transit_qty.total_qty, 0)
                    ELSE COALESCE(st.stock_quantity, 0)
                END::int AS sort_quantity,
                COALESCE(NULLIF(p.pack_quantity, 0), 25)::int AS pack_quantity,
                p.pack_type,
                EXISTS (
                    SELECT 1 FROM product_transit pt
                    WHERE pt.link_id = pcl.id
                      AND pt.is_available_for_preorder
                ) AS in_transit,
                CASE
                    WHEN :scope = 'transit' THEN (
                        SELECT MIN(pt_ea.expected_arrival_date)
                        FROM product_transit pt_ea
                        JOIN product_characteristic_links pcl_ea
                            ON pcl_ea.id = pt_ea.link_id
                           AND pcl_ea.product_id = p.id
                           AND pcl_ea.is_active
                        WHERE pt_ea.is_available_for_preorder
                          AND (
                              CAST(:arrival_to AS date) IS NULL
                              OR pt_ea.expected_arrival_date <= CAST(:arrival_to AS date)
                          )
                    )
                    ELSE NULL
                END AS earliest_arrival_date,
                COALESCE(va.available_growths, ARRAY[]::int[]) AS available_growths,
                COALESCE(va.available_sizes, ARRAY[]::text[]) AS available_sizes,
                COALESCE(va.available_weights, ARRAY[]::int[]) AS available_weights,
                COALESCE(va.variant_count, 1)::int AS variant_count,
                COALESCE(price_stats.min_price_rub, COALESCE(pr.price_rub, 0))::float AS min_price_rub,
                ch.name AS characteristic_name,
                ch.growth_cm,
                ch.size,
                ch.weight_g
            FROM products p
            LEFT JOIN categories c ON c.id = p.category_id AND c.is_active
            JOIN product_characteristic_links pcl
                ON pcl.product_id = p.id AND pcl.is_active
            JOIN characteristics ch ON ch.id = pcl.characteristic_id
            LEFT JOIN LATERAL (
                SELECT price_rub FROM product_prices
                WHERE link_id = pcl.id
                ORDER BY updated_at DESC NULLS LAST
                LIMIT 1
            ) pr ON true
            LEFT JOIN LATERAL (
                SELECT stock_quantity FROM product_stocks
                WHERE link_id = pcl.id
                ORDER BY updated_at DESC NULLS LAST
                LIMIT 1
            ) st ON true
            LEFT JOIN LATERAL (
                SELECT COALESCE(SUM(sub.qty), 0)::int AS total_qty
                FROM (
                    SELECT
                        CASE
                            WHEN pt.max_preorder_quantity IS NOT NULL THEN LEAST(
                                GREATEST(
                                    0,
                                    pt.transit_quantity - COALESCE((
                                        SELECT COALESCE(SUM(oi.quantity), 0)::int
                                        FROM order_items oi
                                        JOIN orders o ON o.id = oi.order_id
                                        WHERE oi.transit_id = pt.id
                                          AND oi.is_preorder = true
                                          AND o.status NOT IN ('canceled', 'rejected', 'draft')
                                    ), 0)
                                ),
                                pt.max_preorder_quantity
                            )
                            ELSE GREATEST(
                                0,
                                pt.transit_quantity - COALESCE((
                                    SELECT COALESCE(SUM(oi.quantity), 0)::int
                                    FROM order_items oi
                                    JOIN orders o ON o.id = oi.order_id
                                    WHERE oi.transit_id = pt.id
                                      AND oi.is_preorder = true
                                      AND o.status NOT IN ('canceled', 'rejected', 'draft')
                                ), 0)
                            )
                        END AS qty
                    FROM product_transit pt
                    JOIN product_characteristic_links pcl_t
                        ON pcl_t.id = pt.link_id AND pcl_t.product_id = p.id
                    WHERE pt.is_available_for_preorder
                      AND (
                          CAST(:arrival_to AS date) IS NULL
                          OR pt.expected_arrival_date <= CAST(:arrival_to AS date)
                      )
                ) sub
                WHERE sub.qty > 0
            ) product_transit_qty ON true
            LEFT JOIN variant_agg va ON va.product_id = p.id
            LEFT JOIN LATERAL (
                SELECT MIN(
                    CASE
                        WHEN :scope = 'transit' THEN COALESCE(ptx.price_rub, prx.price_rub)
                        ELSE prx.price_rub
                    END
                )::float AS min_price_rub
                FROM product_characteristic_links pclx
                LEFT JOIN LATERAL (
                    SELECT stock_quantity FROM product_stocks
                    WHERE link_id = pclx.id
                    ORDER BY updated_at DESC NULLS LAST
                    LIMIT 1
                ) stx ON true
                LEFT JOIN LATERAL (
                    SELECT 1 AS in_transit FROM product_transit pt
                    WHERE pt.link_id = pclx.id AND pt.is_available_for_preorder
                    LIMIT 1
                ) trx ON true
                LEFT JOIN LATERAL (
                    SELECT price_rub FROM product_prices
                    WHERE link_id = pclx.id
                    ORDER BY updated_at DESC NULLS LAST
                    LIMIT 1
                ) prx ON true
                LEFT JOIN LATERAL (
                    SELECT MIN(pt.price_rub) AS price_rub
                    FROM product_transit pt
                    WHERE pt.link_id = pclx.id
                      AND pt.is_available_for_preorder
                      AND pt.price_rub IS NOT NULL
                      AND (
                          CAST(:arrival_to AS date) IS NULL
                          OR pt.expected_arrival_date <= CAST(:arrival_to AS date)
                      )
                ) ptx ON true
                WHERE pclx.product_id = p.id
                  AND pclx.is_active
                  AND (
                      (:scope = 'in_stock' AND COALESCE(stx.stock_quantity, 0) > 0)
                      OR (:scope = 'transit' AND trx IS NOT NULL)
                  )
            ) price_stats ON true
            LEFT JOIN LATERAL (
                SELECT pi.image_path
                FROM product_images pi
                WHERE pi.product_id = p.id
                ORDER BY pi.is_main DESC, pi.sort_order ASC
                LIMIT 1
            ) main_img ON true
            WHERE p.is_active
        """
        params: dict = {"scope": "in_stock", "arrival_to": None}
        if product_id:
            sql += " AND p.id = :product_id"
            params["product_id"] = str(product_id)
        return sql, params

    def _scope_clause(self, scope: str) -> str:
        if scope == "transit":
            return """
                AND EXISTS (
                    SELECT 1 FROM product_transit pt
                    WHERE pt.link_id = pcl.id AND pt.is_available_for_preorder
                )
            """
        return """
            AND COALESCE(st.stock_quantity, 0) > 0
        """

    def _apply_filters(self, sql: str, params: dict, filters: CatalogFilters) -> str:
        if filters.category_id:
            sql += " AND p.category_id = :category_id"
            params["category_id"] = str(filters.category_id)
        if filters.q:
            clause, search_params = build_catalog_name_search_clause("p.name", filters.q)
            sql += f" AND ({clause})"
            params.update(search_params)
        if filters.color_name:
            sql += " AND p.color_name = :color_name"
            params["color_name"] = filters.color_name
        if filters.country:
            sql += " AND p.country = :country"
            params["country"] = filters.country
        if filters.is_hit is not None:
            sql += " AND p.is_hit = :is_hit"
            params["is_hit"] = filters.is_hit
        if filters.is_new is not None:
            sql += " AND p.is_new = :is_new"
            params["is_new"] = filters.is_new
        if filters.growth_cm_min is not None:
            sql += " AND ch.growth_cm >= :growth_cm_min"
            params["growth_cm_min"] = filters.growth_cm_min
        if filters.growth_cm_max is not None:
            sql += " AND ch.growth_cm <= :growth_cm_max"
            params["growth_cm_max"] = filters.growth_cm_max
        if filters.size:
            sql += " AND ch.size = :size"
            params["size"] = filters.size
        if filters.weight_g_min is not None:
            sql += " AND ch.weight_g >= :weight_g_min"
            params["weight_g_min"] = filters.weight_g_min
        if filters.weight_g_max is not None:
            sql += " AND ch.weight_g <= :weight_g_max"
            params["weight_g_max"] = filters.weight_g_max
        if filters.price_min is not None:
            sql += " AND COALESCE(pr.price_rub, 0) >= :price_min"
            params["price_min"] = filters.price_min
        if filters.price_max is not None:
            sql += " AND COALESCE(pr.price_rub, 0) <= :price_max"
            params["price_max"] = filters.price_max
        if filters.scope == "transit" and filters.arrival_to is not None:
            sql += """
                AND EXISTS (
                    SELECT 1 FROM product_transit pt
                    WHERE pt.link_id = pcl.id
                      AND pt.is_available_for_preorder
                      AND pt.expected_arrival_date <= :arrival_to
                )
            """
            params["arrival_to"] = filters.arrival_to.isoformat()
        return sql

    def _filtered_product_sql(self, filters: CatalogFilters) -> tuple[str, dict]:
        sql, params = self._base_sql()
        params["scope"] = filters.scope
        params["arrival_to"] = (
            filters.arrival_to.isoformat() if filters.arrival_to is not None else None
        )
        sql += self._scope_clause(filters.scope)
        sql = self._apply_filters(sql, params, filters)
        sql += " ORDER BY p.id, sort_quantity DESC NULLS LAST, p.name ASC"
        return f"SELECT * FROM ({sql}) sub", params

    def count_products(self, filters: CatalogFilters) -> int:
        """Без variant_agg / image — только DISTINCT product_id."""
        sql = """
            SELECT COUNT(DISTINCT p.id)::int AS cnt
            FROM products p
            JOIN product_characteristic_links pcl
                ON pcl.product_id = p.id AND pcl.is_active
            JOIN characteristics ch ON ch.id = pcl.characteristic_id
            LEFT JOIN LATERAL (
                SELECT price_rub FROM product_prices
                WHERE link_id = pcl.id
                ORDER BY updated_at DESC NULLS LAST
                LIMIT 1
            ) pr ON true
            LEFT JOIN LATERAL (
                SELECT stock_quantity FROM product_stocks
                WHERE link_id = pcl.id
                ORDER BY updated_at DESC NULLS LAST
                LIMIT 1
            ) st ON true
            WHERE p.is_active
        """
        params: dict = {
            "scope": filters.scope,
            "arrival_to": (
                filters.arrival_to.isoformat() if filters.arrival_to is not None else None
            ),
        }
        sql += self._scope_clause(filters.scope)
        sql = self._apply_filters(sql, params, filters)
        row = self._db.execute(text(sql), params).mappings().first()
        return int(row["cnt"]) if row else 0

    def list_products(self, filters: CatalogFilters) -> list[dict]:
        inner, params = self._filtered_product_sql(filters)
        order_by = catalog_order_by_sql(normalize_catalog_sort(filters.sort))
        sql = f"{inner} ORDER BY {order_by}"
        limit = min(max(filters.limit, 1), 200)
        offset = max(filters.offset, 0)
        sql += " LIMIT :limit OFFSET :offset"
        params["limit"] = limit
        params["offset"] = offset
        rows = self._db.execute(text(sql), params).mappings().all()
        return [dict(r) for r in rows]

    def resolve_cart_links(self, link_ids: list[UUID]) -> list[dict]:
        if not link_ids:
            return []
        rows = self._db.execute(
            text(
                """
                SELECT DISTINCT ON (pcl.id)
                    pcl.id AS link_id,
                    p.id AS product_id,
                    p.name,
                    ch.name AS characteristic_name,
                    ch.growth_cm,
                    ch.size,
                    ch.weight_g,
                    main_img.image_path AS image_url,
                    COALESCE(st.stock_quantity, 0)::int AS stock_quantity,
                    EXISTS (
                        SELECT 1 FROM product_transit pt
                        WHERE pt.link_id = pcl.id
                          AND pt.is_available_for_preorder
                    ) AS in_transit,
                    COALESCE(pr.price_rub, 0)::float AS price_rub,
                    COALESCE(NULLIF(p.pack_quantity, 0), 25)::int AS pack_quantity,
                    p.pack_type,
                    transit_pre.max_preorder_quantity
                FROM product_characteristic_links pcl
                JOIN products p ON p.id = pcl.product_id AND p.is_active
                JOIN characteristics ch ON ch.id = pcl.characteristic_id
                LEFT JOIN LATERAL (
                    SELECT pi.image_path
                    FROM product_images pi
                    WHERE pi.product_id = p.id
                    ORDER BY pi.is_main DESC, pi.sort_order ASC
                    LIMIT 1
                ) main_img ON true
                LEFT JOIN LATERAL (
                    SELECT price_rub FROM product_prices
                    WHERE link_id = pcl.id
                    ORDER BY updated_at DESC NULLS LAST
                    LIMIT 1
                ) pr ON true
                LEFT JOIN LATERAL (
                    SELECT stock_quantity FROM product_stocks
                    WHERE link_id = pcl.id
                    ORDER BY updated_at DESC NULLS LAST
                    LIMIT 1
                ) st ON true
                LEFT JOIN LATERAL (
                    SELECT pt.max_preorder_quantity
                    FROM product_transit pt
                    WHERE pt.link_id = pcl.id
                      AND pt.is_available_for_preorder
                    ORDER BY pt.expected_arrival_date
                    LIMIT 1
                ) transit_pre ON true
                WHERE pcl.id = ANY(CAST(:link_ids AS uuid[]))
                  AND pcl.is_active
                ORDER BY pcl.id, COALESCE(st.stock_quantity, 0) DESC
                """
            ),
            {"link_ids": [str(x) for x in link_ids]},
        ).mappings().all()
        return [dict(r) for r in rows]

    def get_product(self, product_id: UUID, *, scope: str = "in_stock") -> dict | None:
        sql, params = self._base_sql(product_id=product_id)
        params["scope"] = scope
        sql += self._scope_clause(scope)
        sql += " ORDER BY p.id, sort_quantity DESC LIMIT 1"
        row = self._db.execute(text(sql), params).mappings().first()
        return dict(row) if row else None

    def _scoped_links_from(self, scope: str) -> str:
        return f"""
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
            {self._scope_clause(scope)}
        """

    def get_filter_facets(self, scope: str = "in_stock") -> dict:
        params: dict = {"scope": scope}
        from_clause = self._scoped_links_from(scope)

        cat_rows = self._db.execute(
            text(
                f"""
                SELECT c.id, c.name, COALESCE(c.sort_order, 0)::int AS sort_order,
                       COUNT(DISTINCT p.id)::int AS product_count
                FROM categories c
                JOIN products p ON p.category_id = c.id AND p.is_active
                JOIN product_characteristic_links pcl
                    ON pcl.product_id = p.id AND pcl.is_active
                JOIN characteristics ch ON ch.id = pcl.characteristic_id
                LEFT JOIN LATERAL (
                    SELECT stock_quantity FROM product_stocks
                    WHERE link_id = pcl.id
                    ORDER BY updated_at DESC NULLS LAST
                    LIMIT 1
                ) st ON true
                WHERE c.is_active
                  AND c.name NOT ILIKE '<%'
                  AND c.name NOT ILIKE '%нет номенклатур%'
                {self._scope_clause(scope)}
                GROUP BY c.id, c.name, c.sort_order
                HAVING COUNT(DISTINCT p.id) > 0
                ORDER BY c.sort_order, c.name
                """
            ),
            params,
        ).mappings().all()

        color_rows = self._db.execute(
            text(
                f"""
                SELECT DISTINCT p.color_name AS name
                {from_clause}
                  AND p.color_name IS NOT NULL
                  AND TRIM(p.color_name) <> ''
                  AND p.color_name <> '—'
                ORDER BY name
                """
            ),
            params,
        ).mappings().all()

        country_rows = self._db.execute(
            text(
                f"""
                SELECT DISTINCT p.country AS name
                {from_clause}
                  AND p.country IS NOT NULL
                  AND TRIM(p.country) <> ''
                  AND p.country <> '—'
                ORDER BY name
                """
            ),
            params,
        ).mappings().all()

        attr_rows = self._db.execute(
            text(
                f"""
                SELECT p.category_id,
                    COALESCE(
                        array_agg(DISTINCT ch.growth_cm ORDER BY ch.growth_cm)
                        FILTER (WHERE ch.growth_cm IS NOT NULL),
                        ARRAY[]::int[]
                    ) AS growth_cm,
                    COALESCE(
                        array_agg(DISTINCT ch.size ORDER BY ch.size)
                        FILTER (WHERE ch.size IS NOT NULL AND TRIM(ch.size) <> ''),
                        ARRAY[]::text[]
                    ) AS sizes,
                    COALESCE(
                        array_agg(DISTINCT ch.weight_g ORDER BY ch.weight_g)
                        FILTER (WHERE ch.weight_g IS NOT NULL),
                        ARRAY[]::int[]
                    ) AS weights_g
                {from_clause}
                  AND p.category_id IS NOT NULL
                GROUP BY p.category_id
                """
            ),
            params,
        ).mappings().all()

        attributes_by_category: dict[str, dict] = {}
        for row in attr_rows:
            cid = str(row["category_id"]).lower()
            attributes_by_category[cid] = {
                "growth_cm": [int(x) for x in (row["growth_cm"] or []) if x is not None],
                "sizes": [str(x) for x in (row["sizes"] or []) if x],
                "weights_g": [int(x) for x in (row["weights_g"] or []) if x is not None],
            }

        return {
            "categories": [dict(r) for r in cat_rows],
            "colors": [str(r["name"]) for r in color_rows],
            "countries": [str(r["name"]) for r in country_rows],
            "attributes_by_category": attributes_by_category,
        }

    def list_arrival_waves(self) -> list[dict]:
        """Волны прибытия для ленты «В пути»: дата → страны → число SKU."""
        rows = self._db.execute(
            text(
                """
                SELECT
                    pt.expected_arrival_date AS arrival_date,
                    COALESCE(
                        array_agg(DISTINCT p.country ORDER BY p.country)
                        FILTER (
                            WHERE p.country IS NOT NULL
                              AND TRIM(p.country) <> ''
                              AND p.country <> '—'
                        ),
                        ARRAY[]::text[]
                    ) AS countries,
                    COUNT(DISTINCT p.id)::int AS product_count
                FROM product_transit pt
                JOIN product_characteristic_links pcl
                    ON pcl.id = pt.link_id AND pcl.is_active
                JOIN products p ON p.id = pcl.product_id AND p.is_active
                WHERE pt.is_available_for_preorder
                GROUP BY pt.expected_arrival_date
                HAVING COUNT(DISTINCT p.id) > 0
                ORDER BY pt.expected_arrival_date
                """
            ),
        ).mappings().all()
        return [
            {
                "arrival_date": r["arrival_date"],
                "countries": [str(c) for c in (r["countries"] or []) if c],
                "product_count": int(r["product_count"] or 0),
            }
            for r in rows
        ]

    def list_product_variants(self, product_id: UUID, *, scope: str = "in_stock") -> list[dict]:
        scope_clause = self._scope_clause(scope).replace("pcl.", "pcl.")
        rows = self._db.execute(
            text(
                f"""
                SELECT
                    pcl.id AS link_id,
                    ch.name AS characteristic_name,
                    ch.growth_cm,
                    ch.size,
                    ch.weight_g,
                    COALESCE(pr.price_rub, 0)::float AS price_rub,
                    COALESCE(st.stock_quantity, 0)::int AS stock_quantity,
                    COALESCE(NULLIF(p.pack_quantity, 0), 25)::int AS pack_quantity,
                    p.pack_type,
                    EXISTS (
                        SELECT 1 FROM product_transit pt
                        WHERE pt.link_id = pcl.id AND pt.is_available_for_preorder
                    ) AS in_transit,
                    NULL::date AS expected_arrival_date,
                    NULL::int AS max_preorder_quantity
                FROM product_characteristic_links pcl
                JOIN products p ON p.id = pcl.product_id AND p.is_active
                JOIN characteristics ch ON ch.id = pcl.characteristic_id
                LEFT JOIN LATERAL (
                    SELECT price_rub FROM product_prices
                    WHERE link_id = pcl.id
                    ORDER BY updated_at DESC NULLS LAST
                    LIMIT 1
                ) pr ON true
                LEFT JOIN LATERAL (
                    SELECT stock_quantity FROM product_stocks
                    WHERE link_id = pcl.id
                    ORDER BY updated_at DESC NULLS LAST
                    LIMIT 1
                ) st ON true
                WHERE pcl.product_id = :product_id AND pcl.is_active
                {scope_clause}
                ORDER BY ch.growth_cm NULLS LAST, ch.size
                """
            ),
            {"product_id": str(product_id)},
        ).mappings().all()
        return [dict(r) for r in rows]

    def list_product_images(self, product_id: UUID) -> list[dict]:
        rows = self._db.execute(
            text(
                """
                SELECT image_path, is_main, sort_order
                FROM product_images
                WHERE product_id = :product_id
                ORDER BY is_main DESC, sort_order ASC
                """
            ),
            {"product_id": str(product_id)},
        ).mappings().all()
        return [dict(r) for r in rows]
