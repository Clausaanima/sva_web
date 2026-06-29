#!/usr/bin/env python3
"""EXPLAIN (ANALYZE, BUFFERS) для hot paths каталога — phase 11.11 baseline."""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path

import psycopg

_BACKEND = Path(__file__).resolve().parents[1]
if str(_BACKEND) not in sys.path:
    sys.path.insert(0, str(_BACKEND))

QUERIES: dict[str, str] = {
    "list_catalog_in_stock": """
        EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
        WITH variant_agg AS (
            SELECT pcl.product_id,
                   ARRAY[]::int[] AS available_growths,
                   ARRAY[]::text[] AS available_sizes,
                   ARRAY[]::int[] AS available_weights
            FROM product_characteristic_links pcl
            JOIN products p ON p.id = pcl.product_id AND p.is_active
            WHERE pcl.is_active
            GROUP BY pcl.product_id
        )
        SELECT DISTINCT ON (p.id) p.id, p.name
        FROM products p
        JOIN product_characteristic_links pcl ON pcl.product_id = p.id AND pcl.is_active
        LEFT JOIN LATERAL (
            SELECT stock_quantity FROM product_stocks
            WHERE link_id = pcl.id
            ORDER BY updated_at DESC NULLS LAST
            LIMIT 1
        ) st ON true
        WHERE p.is_active AND COALESCE(st.stock_quantity, 0) > 0
        ORDER BY p.id
        LIMIT 50
    """,
    "catalog_search_rose": """
        EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
        SELECT p.id, p.name
        FROM products p
        WHERE p.is_active
          AND position('rose' in lower(replace(p.name, 'ё', 'е'))) > 0
        LIMIT 50
    """,
    "facets_categories": """
        EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
        SELECT c.id, COUNT(DISTINCT p.id)
        FROM categories c
        JOIN products p ON p.category_id = c.id AND p.is_active
        JOIN product_characteristic_links pcl ON pcl.product_id = p.id AND pcl.is_active
        LEFT JOIN LATERAL (
            SELECT stock_quantity FROM product_stocks
            WHERE link_id = pcl.id
            ORDER BY updated_at DESC NULLS LAST
            LIMIT 1
        ) st ON true
        WHERE c.is_active AND COALESCE(st.stock_quantity, 0) > 0
        GROUP BY c.id
    """,
}


def _db_url() -> str:
    url = os.environ.get("DATABASE_URL")
    if url:
        return url.replace("postgresql+psycopg://", "postgresql://", 1)
    from app.core.config import get_settings

    return get_settings().database_url.replace("postgresql+psycopg://", "postgresql://", 1)


def _summarize(plan: list) -> dict:
    root = plan[0]["Plan"] if plan else {}
    return {
        "execution_ms": round(plan[0].get("Execution Time", 0), 2) if plan else None,
        "planning_ms": round(plan[0].get("Planning Time", 0), 2) if plan else None,
        "node_type": root.get("Node Type"),
        "relation_name": root.get("Relation Name"),
        "index_name": root.get("Index Name"),
    }


def main() -> None:
    out: dict[str, object] = {}
    with psycopg.connect(_db_url()) as conn:
        with conn.cursor() as cur:
            for name, sql in QUERIES.items():
                cur.execute(sql)
                plan = cur.fetchone()[0]
                out[name] = _summarize(plan)

    print(json.dumps(out, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
