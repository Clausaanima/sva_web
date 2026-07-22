"""Import pack multiplicity (pack_quantity / pack_type) and missing catalog rows from XLSX."""
from __future__ import annotations

import os
import re
import sys
from collections import Counter, defaultdict
from dataclasses import dataclass
from pathlib import Path

import openpyxl
import psycopg

_BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(_BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(_BACKEND_ROOT))

from scripts.import_catalog_xlsx import (  # noqa: E402
    _infer_color,
    _slug,
    _stable_uuid,
)

DEFAULT_XLSX = Path(
    os.environ.get(
        "PACK_XLSX_PATH",
        r"c:\Users\User\Downloads\Telegram Desktop\кратность для программиста.xlsx",
    )
)

PACK_TYPE_MAP: dict[str, str] = {
    "шт": "пачка",
    "пуч": "пучок",
    "упак": "упаковка",
}


@dataclass(frozen=True)
class PackRow:
    name: str
    pack_quantity: int
    pack_type: str
    category_name: str


def _db_url() -> str:
    return os.environ.get(
        "DATABASE_URL",
        "postgresql://postgres:SvaPostgres_2026!@127.0.0.1:5433/sva",
    ).replace("postgresql+psycopg://", "postgresql://")


def _normalize_pack_type(raw: str | None) -> str:
    key = (raw or "").strip().lower()
    return PACK_TYPE_MAP.get(key, key or "пачка")


def _normalize_product_name(name: str) -> str:
    """Collapse spaces and strip parenthetical suffixes for fuzzy name match."""
    s = name.casefold().strip()
    s = re.sub(r"\s+", " ", s)
    s = re.sub(r"\s*\([^)]*\)\s*", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def _build_pack_indexes(
    products: list[PackRow],
) -> tuple[dict[str, PackRow], dict[str, PackRow], dict[str, tuple[int, str]]]:
    by_name = {row.name: row for row in products}
    by_norm: dict[str, PackRow] = {}
    cat_buckets: dict[str, Counter[tuple[int, str]]] = defaultdict(Counter)
    for row in products:
        norm = _normalize_product_name(row.name)
        by_norm.setdefault(norm, row)
        cat_buckets[row.category_name][(row.pack_quantity, row.pack_type)] += 1
    cat_mode = {
        category: counter.most_common(1)[0][0]
        for category, counter in cat_buckets.items()
    }
    return by_name, by_norm, cat_mode


def _update_product_pack(
    cur: psycopg.Cursor,
    *,
    product_id: str,
    pack_quantity: int,
    pack_type: str,
) -> bool:
    cur.execute(
        """
        UPDATE products
        SET pack_quantity = %s,
            pack_type = %s,
            updated_at = NOW()
        WHERE id = %s
          AND (
            pack_quantity IS DISTINCT FROM %s
            OR pack_type IS DISTINCT FROM %s
          )
        """,
        (pack_quantity, pack_type, product_id, pack_quantity, pack_type),
    )
    return cur.rowcount > 0


def _is_category_row(packing: object) -> bool:
    return bool(re.search(r"поз\.?$", str(packing or "").strip(), re.IGNORECASE))


def load_pack_rows(xlsx_path: Path) -> tuple[list[str], list[PackRow]]:
    wb = openpyxl.load_workbook(xlsx_path, read_only=True, data_only=True)
    ws = wb[wb.sheetnames[0]]
    categories: list[str] = []
    products: list[PackRow] = []
    current_category = ""

    for row_i, row in enumerate(ws.iter_rows(values_only=True)):
        if row_i == 0 or not row:
            continue
        name_raw, packing_raw, pack_type_raw = row[0], row[1], row[2] if len(row) > 2 else None
        name = str(name_raw).strip() if name_raw is not None else ""
        if not name:
            continue

        if _is_category_row(packing_raw):
            current_category = name
            categories.append(name)
            continue

        if not isinstance(packing_raw, (int, float)):
            continue
        if not current_category:
            raise RuntimeError(f"Product without category at row {row_i + 1}: {name}")

        products.append(
            PackRow(
                name=name,
                pack_quantity=max(1, int(packing_raw)),
                pack_type=_normalize_pack_type(
                    str(pack_type_raw).strip() if pack_type_raw is not None else None
                ),
                category_name=current_category,
            ),
        )

    wb.close()
    return categories, products


def _ensure_category(
    cur: psycopg.Cursor,
    *,
    category_name: str,
    category_ids: dict[str, str],
    next_sort_order: list[int],
) -> str:
    if category_name in category_ids:
        return category_ids[category_name]

    cur.execute(
        "SELECT id FROM categories WHERE name = %s LIMIT 1",
        (category_name,),
    )
    existing = cur.fetchone()
    if existing:
        category_ids[category_name] = str(existing[0])
        return category_ids[category_name]

    cat_ext = f"xlsx-cat-{_slug(category_name)}"
    cat_id = _stable_uuid("xlsx-category", cat_ext)
    category_ids[category_name] = cat_id
    next_sort_order[0] += 1
    cur.execute(
        """
        INSERT INTO categories (id, external_id_1c, name, sort_order, is_active)
        VALUES (%s, %s, %s, %s, true)
        ON CONFLICT (external_id_1c) DO UPDATE SET
            name = EXCLUDED.name,
            is_active = true
        RETURNING id
        """,
        (cat_id, cat_ext, category_name, next_sort_order[0]),
    )
    row = cur.fetchone()
    if row:
        category_ids[category_name] = str(row[0])
    return category_ids[category_name]


def _insert_minimal_variant(
    cur: psycopg.Cursor,
    *,
    prod_id: str,
    prod_ext: str,
) -> None:
    char_ext = f"{prod_ext}-std"
    char_id = _stable_uuid("xlsx-char", char_ext)
    link_id = _stable_uuid("xlsx-link", char_ext)

    cur.execute(
        """
        INSERT INTO characteristics (id, external_id_1c, name, growth_cm, size, weight_g)
        VALUES (%s, %s, 'стандарт', NULL, NULL, NULL)
        ON CONFLICT (external_id_1c) DO UPDATE SET name = EXCLUDED.name
        """,
        (char_id, char_ext),
    )
    cur.execute(
        """
        INSERT INTO product_characteristic_links (id, product_id, characteristic_id, is_active)
        VALUES (%s, %s, %s, true)
        ON CONFLICT (product_id, characteristic_id) DO UPDATE SET is_active = true
        """,
        (link_id, prod_id, char_id),
    )
    cur.execute("DELETE FROM product_prices WHERE link_id = %s", (link_id,))
    cur.execute(
        """
        INSERT INTO product_prices (link_id, price_rub, price_type)
        VALUES (%s, 0, 'Оптовая')
        """,
        (link_id,),
    )
    cur.execute("DELETE FROM product_stocks WHERE link_id = %s", (link_id,))
    cur.execute(
        """
        INSERT INTO product_stocks (link_id, stock_quantity, next_delivery_date)
        VALUES (%s, 0, CURRENT_DATE + 5)
        """,
        (link_id,),
    )


def import_pack_multiplicity(conn: psycopg.Connection, xlsx_path: Path) -> dict[str, int]:
    categories, products = load_pack_rows(xlsx_path)
    if not products:
        raise RuntimeError(f"No product rows loaded from {xlsx_path}")

    stats = {
        "updated_pack": 0,
        "updated_pack_by_norm": 0,
        "updated_pack_by_category": 0,
        "inserted_products": 0,
        "inserted_categories": 0,
        "skipped_existing": 0,
    }
    pack_by_name, pack_by_norm, pack_by_category = _build_pack_indexes(products)

    with conn.cursor() as cur:
        cur.execute(
            """
            ALTER TABLE products
                ADD COLUMN IF NOT EXISTS pack_quantity INTEGER,
                ADD COLUMN IF NOT EXISTS pack_type TEXT
            """
        )
        cur.execute("SELECT id, name FROM products")
        products_by_name = {name: str(prod_id) for prod_id, name in cur.fetchall()}

        cur.execute("SELECT COALESCE(MAX(sort_order), 0) FROM categories")
        next_sort_order = [int(cur.fetchone()[0] or 0)]
        category_ids: dict[str, str] = {}

        cur.execute("SELECT id, name FROM categories")
        for cat_id, cat_name in cur.fetchall():
            category_ids[cat_name] = str(cat_id)

        initial_category_count = len(category_ids)

        for category_name in categories:
            _ensure_category(
                cur,
                category_name=category_name,
                category_ids=category_ids,
                next_sort_order=next_sort_order,
            )

        stats["inserted_categories"] = len(category_ids) - initial_category_count

        for row in products:
            if row.name in products_by_name:
                if _update_product_pack(
                    cur,
                    product_id=products_by_name[row.name],
                    pack_quantity=row.pack_quantity,
                    pack_type=row.pack_type,
                ):
                    stats["updated_pack"] += 1
                else:
                    stats["skipped_existing"] += 1
                continue

            cat_id = _ensure_category(
                cur,
                category_name=row.category_name,
                category_ids=category_ids,
                next_sort_order=next_sort_order,
            )
            prod_ext = f"xlsx-prod-{_slug(row.name)}-{_slug(row.category_name)}"
            prod_id = _stable_uuid("xlsx-product", prod_ext)

            cur.execute(
                """
                INSERT INTO products (
                    id, external_id_1c, name, category_id, color_name, country,
                    description, is_hit, is_new, pack_quantity, pack_type, is_active
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, false, false, %s, %s, true)
                ON CONFLICT (external_id_1c) DO NOTHING
                """,
                (
                    prod_id,
                    prod_ext,
                    row.name,
                    cat_id,
                    _infer_color(row.name),
                    "—",
                    row.category_name,
                    row.pack_quantity,
                    row.pack_type,
                ),
            )
            if cur.rowcount == 0:
                cur.execute(
                    "SELECT id FROM products WHERE external_id_1c = %s",
                    (prod_ext,),
                )
                existing = cur.fetchone()
                if existing:
                    products_by_name[row.name] = str(existing[0])
                stats["skipped_existing"] += 1
                continue

            products_by_name[row.name] = prod_id
            _insert_minimal_variant(cur, prod_id=prod_id, prod_ext=prod_ext)
            stats["inserted_products"] += 1

        cur.execute(
            """
            SELECT p.id::text, p.name, c.name
            FROM products p
            LEFT JOIN categories c ON c.id = p.category_id
            WHERE p.pack_quantity IS NULL
            """
        )
        for product_id, product_name, category_name in cur.fetchall():
            pack_row = pack_by_norm.get(_normalize_product_name(product_name))
            if pack_row is not None:
                if _update_product_pack(
                    cur,
                    product_id=product_id,
                    pack_quantity=pack_row.pack_quantity,
                    pack_type=pack_row.pack_type,
                ):
                    stats["updated_pack_by_norm"] += 1
                continue

            if not category_name:
                continue
            cat_pack = pack_by_category.get(category_name)
            if cat_pack is None:
                continue
            pack_quantity, pack_type = cat_pack
            if _update_product_pack(
                cur,
                product_id=product_id,
                pack_quantity=pack_quantity,
                pack_type=pack_type,
            ):
                stats["updated_pack_by_category"] += 1

    return stats


def main() -> None:
    path = Path(os.environ.get("PACK_XLSX_PATH", str(DEFAULT_XLSX)))
    if not path.is_file():
        raise SystemExit(f"XLSX not found: {path}")

    with psycopg.connect(_db_url()) as conn:
        with conn.transaction():
            stats = import_pack_multiplicity(conn, path)

    try:
        from app.cache.redis import purge_keys

        purged = purge_keys("catalog:facets:*")
        if purged:
            print(f"Redis facets cache purged: {purged} keys")
    except Exception:
        pass

    print(
        "Pack import OK · "
        f"updated_pack={stats['updated_pack']} · "
        f"updated_pack_by_norm={stats['updated_pack_by_norm']} · "
        f"updated_pack_by_category={stats['updated_pack_by_category']} · "
        f"inserted_products={stats['inserted_products']} · "
        f"inserted_categories={stats['inserted_categories']} · "
        f"skipped_existing={stats['skipped_existing']} · "
        f"source={path}"
    )


if __name__ == "__main__":
    main()
