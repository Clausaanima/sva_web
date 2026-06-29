"""Catalog seed checks (API-equivalent SQL until phase 3). Exit 0 on success."""
from __future__ import annotations

import os
import sys

import psycopg

from pathlib import Path

# Import constants
sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "site" / "backend" / "scripts"))
from seed_dev_data import (  # noqa: E402
    CATEGORIES,
    CAT_BY_EXT,
    DEMO_USERNAME,
    PRODUCTS,
    TRANSIT_LINKS,
)


def _url() -> str:
    return os.environ.get(
        "DATABASE_URL",
        "postgresql://postgres:SvaPostgres_2026!@127.0.0.1:5433/sva",
    ).replace("postgresql+psycopg://", "postgresql://")


def catalog_rows(cur, *, category_id: str | None = None, color_name: str | None = None, q: str | None = None):
    sql = """
        SELECT DISTINCT p.id, p.name, p.color_name, pr.price_rub, st.stock_quantity
        FROM products p
        JOIN product_characteristic_links pcl ON pcl.product_id = p.id AND pcl.is_active
        LEFT JOIN LATERAL (
            SELECT price_rub FROM product_prices WHERE link_id = pcl.id
            ORDER BY updated_at DESC NULLS LAST LIMIT 1
        ) pr ON true
        LEFT JOIN LATERAL (
            SELECT stock_quantity FROM product_stocks WHERE link_id = pcl.id
            ORDER BY updated_at DESC NULLS LAST LIMIT 1
        ) st ON true
        WHERE p.is_active AND p.external_id_1c LIKE 'seed-prod-%%'
    """
    params: list = []
    if category_id:
        sql += " AND p.category_id = %s"
        params.append(category_id)
    if color_name:
        sql += " AND p.color_name = %s"
        params.append(color_name)
    if q:
        sql += " AND p.name ILIKE %s"
        params.append(f"%{q}%")
    sql += " ORDER BY p.name"
    cur.execute(sql, params)
    return cur.fetchall()


def main() -> int:
    errors: list[str] = []
    with psycopg.connect(_url()) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT COUNT(*) FROM categories WHERE external_id_1c LIKE 'seed-cat-%'")
            if cur.fetchone()[0] != len(CATEGORIES):
                errors.append("categories count")

            cur.execute(
                "SELECT COUNT(*) FROM products WHERE external_id_1c LIKE 'seed-prod-%' AND is_active"
            )
            if cur.fetchone()[0] < 10:
                errors.append("products count")

            cur.execute(
                """
                SELECT COUNT(*) FROM product_prices pp
                JOIN product_characteristic_links pcl ON pcl.id = pp.link_id
                JOIN products p ON p.id = pcl.product_id
                WHERE p.external_id_1c LIKE 'seed-prod-%'
                """
            )
            if cur.fetchone()[0] < 10:
                errors.append("prices count")

            cur.execute("SELECT COUNT(*) FROM product_transit WHERE supplier_order_id_1c LIKE 'seed-transit-%'")
            if cur.fetchone()[0] < len(TRANSIT_LINKS):
                errors.append("transit count")

            cur.execute("SELECT 1 FROM users WHERE username = %s AND is_approved", (DEMO_USERNAME,))
            if not cur.fetchone():
                errors.append("demo user")

            roses_id = CAT_BY_EXT["seed-cat-roses"]
            all_rows = catalog_rows(cur)
            rose_rows = catalog_rows(cur, category_id=roses_id)
            red_rows = catalog_rows(cur, color_name="Красные")

            if len(all_rows) < 10:
                errors.append("catalog all")
            if not rose_rows:
                errors.append("category filter roses empty")
            elif len(rose_rows) >= len(all_rows):
                errors.append("category filter should narrow results")
            if not red_rows:
                errors.append("color filter empty")
            if len(red_rows) >= len(all_rows):
                errors.append("color filter should narrow results")

            cur.execute("SELECT COUNT(*) FROM products WHERE external_id_1c LIKE 'seed-prod-%'")
            first_count = cur.fetchone()[0]

    # Idempotency: counts stable (run seed twice externally; here we only read)
    if first_count != len(PRODUCTS):
        errors.append(f"expected {len(PRODUCTS)} seed products, got {first_count}")

    if errors:
        print("FAIL:", ", ".join(errors), file=sys.stderr)
        print(f"catalog_total={len(all_rows)} roses={len(rose_rows)} red={len(red_rows)}")
        return 1
    print(
        f"SEED_VERIFY_OK catalog={len(all_rows)} "
        f"roses={len(rose_rows)} red={len(red_rows)} transit>={len(TRANSIT_LINKS)}"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
