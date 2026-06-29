"""Минимальный seed для CI и локальных тестов без XLSX."""
from __future__ import annotations

import os
import sys
from pathlib import Path

_BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(_BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(_BACKEND_ROOT))
from datetime import date, timedelta

import psycopg

from scripts.import_catalog_xlsx import _stable_uuid
from scripts.seed_dev_data import CAT_BY_EXT, seed_identity_and_faq

# product_id, ext, name, cat_ext, color, country, variants: (growth_cm, price, stock, in_transit)
_CI_CATALOG: tuple[tuple, ...] = (
    (
        "f1000001-0001-4001-8001-000000000001",
        "ci-rose-red-naomi",
        "Red Naomi",
        "seed-cat-roses",
        "Красные",
        "Эквадор",
        ((60, 125.0, 120, False), (70, 135.0, 80, False)),
    ),
    (
        "f1000002-0001-4001-8001-000000000002",
        "ci-rose-pink-floyd",
        "Pink Floyd",
        "seed-cat-roses",
        "Розовые",
        "Эквадор",
        ((60, 118.0, 90, False),),
    ),
    (
        "f1000003-0001-4001-8001-000000000003",
        "ci-peony-sarah",
        "Sarah Bernhardt",
        "seed-cat-peonies",
        "Розовые",
        "Нидерланды",
        ((40, 210.0, 40, False),),
    ),
    (
        "f1000004-0001-4001-8001-000000000004",
        "ci-tulip-strong",
        "Strong Gold",
        "seed-cat-tulips",
        "Жёлтые",
        "Нидерланды",
        ((45, 95.0, 200, False),),
    ),
    (
        "f1000005-0001-4001-8001-000000000005",
        "ci-hydrangea-mag",
        "Magical",
        "seed-cat-hydrangeas",
        "Синие",
        "Колумбия",
        ((50, 175.0, 60, False),),
    ),
    (
        "f1000006-0001-4001-8001-000000000006",
        "ci-eustoma-mi",
        "Эустома-Ми",
        "seed-cat-eustoma",
        "Белые",
        "Эквадор",
        ((60, 88.0, 150, False),),
    ),
    (
        "f1000007-0001-4001-8001-000000000007",
        "ci-chrysanthemum",
        "Хризантема Санс",
        "seed-cat-chrysanthemums",
        "Белые",
        "Эквадор",
        ((70, 72.0, 100, False),),
    ),
    (
        "f1000008-0001-4001-8001-000000000008",
        "ci-carnation",
        "Гвоздика Nelson",
        "seed-cat-carnations",
        "Красные",
        "Колумбия",
        ((60, 65.0, 110, False),),
    ),
    (
        "f1000009-0001-4001-8001-000000000009",
        "ci-alstroemeria",
        "Alstroemeria Mix",
        "seed-cat-alstroemeria",
        "Микс",
        "Эквадор",
        ((50, 58.0, 75, False),),
    ),
    (
        "f1000010-0001-4001-8001-000000000010",
        "ci-rose-transit",
        "Rose Transit Demo",
        "seed-cat-roses",
        "Красные",
        "Эквадор",
        ((60, 99.0, 0, True),),
    ),
)


def _db_url() -> str:
    return os.environ.get(
        "DATABASE_URL",
        "postgresql://postgres:postgres@127.0.0.1:5432/sva",
    ).replace("postgresql+psycopg://", "postgresql://")


def seed_minimal_catalog(conn: psycopg.Connection) -> int:
    """Вставляет ≥10 SKU для pytest; возвращает число товаров."""
    arrival = date.today() + timedelta(days=7)
    count = 0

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

        for prod_id, ext, name, cat_ext, color, country, variants in _CI_CATALOG:
            cat_id = CAT_BY_EXT[cat_ext]
            cur.execute(
                """
                INSERT INTO products (
                    id, external_id_1c, name, category_id, color_name, country,
                    description, is_hit, is_new, pack_quantity, pack_type, is_active
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, false, false, 25, 'пачка', true)
                ON CONFLICT (external_id_1c) DO UPDATE SET
                    name = EXCLUDED.name,
                    category_id = EXCLUDED.category_id,
                    color_name = EXCLUDED.color_name,
                    country = EXCLUDED.country,
                    is_active = true
                """,
                (prod_id, ext, name, cat_id, color, country, cat_ext),
            )
            count += 1

            for vi, (growth_cm, price, stock, in_transit) in enumerate(variants):
                char_ext = f"{ext}-L{growth_cm}-{vi}"
                char_id = _stable_uuid("ci-char", char_ext)
                link_id = _stable_uuid("ci-link", char_ext)
                cur.execute(
                    """
                    INSERT INTO characteristics (id, external_id_1c, name, growth_cm)
                    VALUES (%s, %s, %s, %s)
                    ON CONFLICT (external_id_1c) DO UPDATE SET growth_cm = EXCLUDED.growth_cm
                    """,
                    (char_id, char_ext, f"{growth_cm} см", growth_cm),
                )
                cur.execute(
                    """
                    INSERT INTO product_characteristic_links (id, product_id, characteristic_id, is_active)
                    VALUES (%s, %s, %s, true)
                    ON CONFLICT (product_id, characteristic_id) DO UPDATE SET is_active = true
                    """,
                    (link_id, prod_id, char_id),
                )
                cur.execute(
                    """
                    INSERT INTO product_prices (link_id, price_rub, price_type)
                    VALUES (%s, %s, 'Оптовая')
                    """,
                    (link_id, price),
                )
                cur.execute(
                    """
                    INSERT INTO product_stocks (link_id, stock_quantity)
                    VALUES (%s, %s)
                    """,
                    (link_id, stock),
                )
                if in_transit:
                    cur.execute(
                        "DELETE FROM product_transit WHERE link_id = %s",
                        (link_id,),
                    )
                    cur.execute(
                        """
                        INSERT INTO product_transit (
                            link_id, transit_quantity, expected_arrival_date,
                            supplier_name, price_rub, is_available_for_preorder
                        ) VALUES (%s, 50, %s, 'CI Supplier', %s, true)
                        """,
                        (link_id, arrival, price),
                    )

    return count


def run_ci_seed(conn: psycopg.Connection) -> int:
    with conn.cursor() as cur:
        seed_identity_and_faq(cur)
    return seed_minimal_catalog(conn)


def main() -> None:
    with psycopg.connect(_db_url()) as conn:
        with conn.transaction():
            n = run_ci_seed(conn)
    print(f"CI seed OK · products={n}")


if __name__ == "__main__":
    main()
