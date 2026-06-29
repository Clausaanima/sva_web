"""Import catalog rows from Excel (replaces seed test products)."""
from __future__ import annotations

import hashlib
import os
import re
import uuid
from collections import defaultdict
from dataclasses import dataclass
from datetime import date, timedelta
from pathlib import Path
from typing import Any

import openpyxl
import psycopg

DEFAULT_XLSX = Path(
    os.environ.get(
        "CATALOG_XLSX_PATH",
        r"c:\Users\User\Downloads\данные для выгрузки в базу данных.xlsx",
    )
)

SKIP_CATEGORY_MARKERS = ("<нет",)


@dataclass(frozen=True)
class VariantRow:
    growth_code: str | None
    country: str | None
    stock_qty: int
    price_rub: float


@dataclass(frozen=True)
class ProductGroup:
    category_label: str
    variety_name: str
    variants: tuple[VariantRow, ...]


def _db_url() -> str:
    return os.environ.get(
        "DATABASE_URL",
        "postgresql://postgres:SvaPostgres_2026!@127.0.0.1:5433/sva",
    ).replace("postgresql+psycopg://", "postgresql://")


def _slug(text: str, max_len: int = 48) -> str:
    s = text.lower().strip()
    s = re.sub(r"[^\w\s-]", "", s, flags=re.UNICODE)
    s = re.sub(r"[-\s]+", "-", s).strip("-")
    if not s:
        s = "item"
    return s[:max_len]


def _stable_uuid(prefix: str, key: str) -> str:
    digest = hashlib.md5(f"{prefix}:{key}".encode("utf-8")).hexdigest()
    return str(uuid.UUID(digest))


def _parse_growth_code(raw: Any) -> tuple[int | None, str | None]:
    if raw is None:
        return None, None
    text = str(raw).strip()
    if not text:
        return None, None
    m = re.match(r"^L\s*(\d+)$", text, re.IGNORECASE)
    if m:
        return int(m.group(1)), None
    if re.match(r"^S[-\s]?\d", text, re.IGNORECASE):
        return None, text
    if text.isdigit():
        return int(text), None
    return None, text


def _parse_int(raw: Any, default: int = 0) -> int:
    if raw is None or raw == "":
        return default
    try:
        return max(0, int(float(raw)))
    except (TypeError, ValueError):
        return default


def _parse_price(raw: Any) -> float:
    if raw is None or raw == "":
        return 0.0
    try:
        return round(float(raw), 2)
    except (TypeError, ValueError):
        return 0.0


def _infer_pack(category_label: str) -> tuple[int, str]:
    low = category_label.lower()
    if "штук" in low or "шт" in low:
        return 25, "пачка"
    if "пучк" in low:
        return 10, "пучок"
    return 25, "пачка"


def _infer_color(variety: str) -> str:
    low = variety.lower()
    for color, keys in (
        ("Белые", ("bianca", "white", "бел", "snow", "avalanche")),
        ("Розовые", ("pink", "роз", "hermosa", "queen")),
        ("Красные", ("red", "крас", "freedom", "explorer")),
        ("Желтые", ("yellow", "желт", "gold")),
        ("Сиреневые", ("lila", "lilac", "сирен", "фиолет")),
        ("Оранжевые", ("orange", "оранж")),
    ):
        if any(k in low for k in keys):
            return color
    return "Смешанные"


def _should_skip_category(label: str) -> bool:
    low = label.lower().strip()
    if not low:
        return True
    return any(m in low for m in SKIP_CATEGORY_MARKERS)


def load_groups(xlsx_path: Path) -> list[ProductGroup]:
    wb = openpyxl.load_workbook(xlsx_path, read_only=True, data_only=True)
    ws = wb.active
    current_category = ""
    buckets: dict[tuple[str, str], list[VariantRow]] = defaultdict(list)

    for row in ws.iter_rows(min_row=2, values_only=True):
        if not row or len(row) < 6:
            continue
        cat_raw, variety_raw, growth_raw, country_raw, stock_raw, price_raw = (
            row[0],
            row[1],
            row[2],
            row[3],
            row[4],
            row[5],
        )
        if cat_raw is not None and str(cat_raw).strip():
            current_category = str(cat_raw).strip()
        if _should_skip_category(current_category):
            continue
        if variety_raw is None or not str(variety_raw).strip():
            continue
        variety = str(variety_raw).strip()
        buckets[(current_category, variety)].append(
            VariantRow(
                growth_code=str(growth_raw).strip() if growth_raw is not None else None,
                country=str(country_raw).strip() if country_raw is not None else None,
                stock_qty=_parse_int(stock_raw),
                price_rub=_parse_price(price_raw),
            ),
        )

    wb.close()
    return [
        ProductGroup(category_label=cat, variety_name=var, variants=tuple(vs))
        for (cat, var), vs in sorted(buckets.items(), key=lambda x: (x[0][0], x[0][1]))
    ]


def clear_demo_catalog(cur: psycopg.Cursor) -> None:
    cur.execute(
        """
        DELETE FROM order_items
        WHERE link_id IN (
            SELECT pcl.id FROM product_characteristic_links pcl
            JOIN products p ON p.id = pcl.product_id
            WHERE p.external_id_1c LIKE 'seed-%' OR p.external_id_1c LIKE 'xlsx-%'
        )
        """
    )
    cur.execute(
        """
        DELETE FROM product_transit
        WHERE link_id IN (
            SELECT pcl.id FROM product_characteristic_links pcl
            JOIN products p ON p.id = pcl.product_id
            WHERE p.external_id_1c LIKE 'seed-%' OR p.external_id_1c LIKE 'xlsx-%'
        )
        """
    )
    for table in ("product_stocks", "product_prices"):
        cur.execute(
            f"""
            DELETE FROM {table}
            WHERE link_id IN (
                SELECT pcl.id FROM product_characteristic_links pcl
                JOIN products p ON p.id = pcl.product_id
                WHERE p.external_id_1c LIKE 'seed-%' OR p.external_id_1c LIKE 'xlsx-%'
            )
            """
        )
    cur.execute(
        """
        DELETE FROM product_characteristic_links
        WHERE product_id IN (
            SELECT id FROM products
            WHERE external_id_1c LIKE 'seed-%' OR external_id_1c LIKE 'xlsx-%'
        )
        """
    )
    cur.execute(
        """
        DELETE FROM characteristics
        WHERE external_id_1c LIKE 'seed-%' OR external_id_1c LIKE 'xlsx-%'
        """
    )
    cur.execute(
        "DELETE FROM products WHERE external_id_1c LIKE 'seed-%' OR external_id_1c LIKE 'xlsx-%'"
    )
    cur.execute(
        "DELETE FROM categories WHERE external_id_1c LIKE 'xlsx-cat-%'"
    )


def import_catalog(conn: psycopg.Connection, xlsx_path: Path) -> int:
    groups = load_groups(xlsx_path)
    if not groups:
        raise RuntimeError(f"No rows loaded from {xlsx_path}")

    category_ids: dict[str, str] = {}
    product_count = 0
    transit_every = 7

    with conn.cursor() as cur:
        cur.execute(
            """
            ALTER TABLE products
                ADD COLUMN IF NOT EXISTS pack_quantity INTEGER,
                ADD COLUMN IF NOT EXISTS pack_type TEXT
            """
        )
        cur.execute(
            """
            ALTER TABLE characteristics
                ADD COLUMN IF NOT EXISTS weight_g INTEGER
            """
        )
        clear_demo_catalog(cur)

        for sort_i, group in enumerate(groups):
            cat_ext = f"xlsx-cat-{_slug(group.category_label)}"
            if cat_ext not in category_ids:
                cat_id = _stable_uuid("xlsx-category", cat_ext)
                category_ids[cat_ext] = cat_id
                cur.execute(
                    """
                    INSERT INTO categories (id, external_id_1c, name, sort_order, is_active)
                    VALUES (%s, %s, %s, %s, true)
                    ON CONFLICT (external_id_1c) DO UPDATE SET
                        name = EXCLUDED.name, sort_order = EXCLUDED.sort_order, is_active = true
                    """,
                    (cat_id, cat_ext, group.category_label, sort_i + 1),
                )

            prod_ext = f"xlsx-prod-{_slug(group.variety_name)}-{_slug(group.category_label)}"
            prod_id = _stable_uuid("xlsx-product", prod_ext)
            pack_qty, pack_type = _infer_pack(group.category_label)
            country = next((v.country for v in group.variants if v.country), None) or "—"
            color_name = _infer_color(group.variety_name)
            is_hit = product_count % 11 == 0
            is_new = product_count % 13 == 0
            in_transit_product = product_count % transit_every == 2

            cur.execute(
                """
                INSERT INTO products (
                    id, external_id_1c, name, category_id, color_name, country,
                    description, is_hit, is_new, pack_quantity, pack_type, is_active
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, true)
                ON CONFLICT (external_id_1c) DO UPDATE SET
                    name = EXCLUDED.name, category_id = EXCLUDED.category_id,
                    color_name = EXCLUDED.color_name, country = EXCLUDED.country,
                    description = EXCLUDED.description,
                    is_hit = EXCLUDED.is_hit, is_new = EXCLUDED.is_new,
                    pack_quantity = EXCLUDED.pack_quantity, pack_type = EXCLUDED.pack_type,
                    is_active = true
                """,
                (
                    prod_id,
                    prod_ext,
                    group.variety_name,
                    category_ids[cat_ext],
                    color_name,
                    country,
                    group.category_label,
                    is_hit,
                    is_new,
                    pack_qty,
                    pack_type,
                ),
            )

            primary_link_id: str | None = None
            for vi, variant in enumerate(group.variants):
                growth_cm, size = _parse_growth_code(variant.growth_code)
                char_key = f"{prod_ext}:{variant.growth_code or 'default'}:{vi}"
                char_ext = f"xlsx-char-{_slug(char_key, 40)}"
                char_id = _stable_uuid("xlsx-char", char_ext)
                link_ext = f"xlsx-link-{_slug(char_key, 40)}"
                link_id = _stable_uuid("xlsx-link", link_ext)

                if growth_cm is not None:
                    char_name = f"{growth_cm} см"
                elif size:
                    char_name = size
                else:
                    char_name = "стандарт"

                cur.execute(
                    """
                    INSERT INTO characteristics (
                        id, external_id_1c, name, growth_cm, size, weight_g
                    ) VALUES (%s, %s, %s, %s, %s, NULL)
                    ON CONFLICT (external_id_1c) DO UPDATE SET
                        name = EXCLUDED.name,
                        growth_cm = EXCLUDED.growth_cm,
                        size = EXCLUDED.size
                    """,
                    (char_id, char_ext, char_name, growth_cm, size),
                )
                cur.execute(
                    """
                    INSERT INTO product_characteristic_links (
                        id, product_id, characteristic_id, is_active
                    ) VALUES (%s, %s, %s, true)
                    ON CONFLICT (id) DO UPDATE SET
                        product_id = EXCLUDED.product_id,
                        characteristic_id = EXCLUDED.characteristic_id,
                        is_active = true
                    """,
                    (link_id, prod_id, char_id),
                )
                cur.execute("DELETE FROM product_prices WHERE link_id = %s", (link_id,))
                cur.execute(
                    """
                    INSERT INTO product_prices (link_id, price_rub, price_type)
                    VALUES (%s, %s, 'Оптовая')
                    """,
                    (link_id, variant.price_rub),
                )
                cur.execute("DELETE FROM product_stocks WHERE link_id = %s", (link_id,))
                cur.execute(
                    """
                    INSERT INTO product_stocks (link_id, stock_quantity, next_delivery_date)
                    VALUES (%s, %s, CURRENT_DATE + 5)
                    """,
                    (link_id, variant.stock_qty),
                )

                if primary_link_id is None:
                    primary_link_id = link_id

                if in_transit_product and vi == 0:
                    tid = _stable_uuid("xlsx-transit", link_id)
                    arrival = date.today() + timedelta(days=14 + (product_count % 21))
                    cur.execute(
                        """
                        DELETE FROM product_transit WHERE link_id = %s
                        """,
                        (link_id,),
                    )
                    cur.execute(
                        """
                        INSERT INTO product_transit (
                            id, link_id, supplier_order_id_1c, transit_quantity,
                            expected_arrival_date, supplier_name, price_rub,
                            is_available_for_preorder, max_preorder_quantity
                        ) VALUES (%s, %s, %s, %s, %s, %s, %s, true, %s)
                        ON CONFLICT (id) DO UPDATE SET
                            link_id = EXCLUDED.link_id,
                            transit_quantity = EXCLUDED.transit_quantity,
                            expected_arrival_date = EXCLUDED.expected_arrival_date,
                            supplier_name = EXCLUDED.supplier_name,
                            price_rub = EXCLUDED.price_rub,
                            max_preorder_quantity = EXCLUDED.max_preorder_quantity,
                            updated_at = NOW()
                        """,
                        (
                            tid,
                            link_id,
                            f"xlsx-transit-{product_count:04d}",
                            max(50, variant.stock_qty * 3),
                            arrival,
                            "Импорт демо",
                            round(variant.price_rub * 0.92, 2),
                            2000,
                        ),
                    )

            product_count += 1

    return product_count


def main() -> None:
    path = Path(os.environ.get("CATALOG_XLSX_PATH", str(DEFAULT_XLSX)))
    if not path.is_file():
        raise SystemExit(f"XLSX not found: {path}")
    with psycopg.connect(_db_url()) as conn:
        with conn.transaction():
            n = import_catalog(conn, path)
    try:
        from app.cache.redis import purge_keys

        purged = purge_keys("catalog:facets:*")
        if purged:
            print(f"Redis facets cache purged: {purged} keys")
    except Exception:
        pass
    print(f"Import OK · products={n} · source={path}")


if __name__ == "__main__":
    main()
