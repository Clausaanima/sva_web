"""Демо-заказы для истории заказов и дашборда статистики (demo user)."""
from __future__ import annotations

import json
from datetime import date, datetime, timedelta, timezone
from typing import Any

DEMO_USER_ID = "e1000001-0001-4001-8001-000000000001"
DEMO_CLIENT_ID = "e2000001-0001-4001-8001-000000000001"
DEMO_CLIENT2_ID = "e2000002-0001-4001-8001-000000000002"
DEMO_MANAGER_ID = "e3000001-0001-4001-8001-000000000003"

MANAGER_SNAPSHOT = {
    "manager_name": "Анна Демо",
    "telegram_url": "https://t.me/sva_demo_manager",
    "whatsapp_url": "https://wa.me/79000000001",
    "phone": "+7 900 000-00-01",
}

# Фиксированные UUID — идемпотентный перезапуск seed.
ORDER_IDS: tuple[str, ...] = (
    "e5000001-0001-4001-8001-000000000001",
    "e5000002-0001-4001-8001-000000000002",
    "e5000003-0001-4001-8001-000000000003",
    "e5000004-0001-4001-8001-000000000004",
    "e5000005-0001-4001-8001-000000000005",
    "e5000006-0001-4001-8001-000000000006",
    "e5000007-0001-4001-8001-000000000007",
    "e5000008-0001-4001-8001-000000000008",
)

ITEM_IDS: tuple[str, ...] = (
    "e5100001-0001-4001-8001-000000000001",
    "e5100002-0001-4001-8001-000000000002",
    "e5100003-0001-4001-8001-000000000003",
    "e5100004-0001-4001-8001-000000000004",
    "e5100005-0001-4001-8001-000000000005",
    "e5100006-0001-4001-8001-000000000006",
    "e5100007-0001-4001-8001-000000000007",
    "e5100008-0001-4001-8001-000000000008",
    "e5100009-0001-4001-8001-000000000009",
    "e5100010-0001-4001-8001-000000000010",
    "e5100011-0001-4001-8001-000000000011",
    "e5100012-0001-4001-8001-000000000012",
    "e5100013-0001-4001-8001-000000000013",
    "e5100014-0001-4001-8001-000000000014",
    "e5100015-0001-4001-8001-000000000015",
    "e5100016-0001-4001-8001-000000000016",
)


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _fetch_in_stock_lines(cur, *, limit: int = 12) -> list[dict[str, Any]]:
    cur.execute(
        """
        SELECT DISTINCT ON (p.id)
            pcl.id::text AS link_id,
            COALESCE(pr.price_rub, 0)::float AS price_rub,
            p.name AS product_name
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
          AND COALESCE(st.stock_quantity, 0) > 0
          AND NOT EXISTS (
              SELECT 1 FROM product_transit pt
              WHERE pt.link_id = pcl.id AND pt.is_available_for_preorder
          )
        ORDER BY p.id, COALESCE(st.stock_quantity, 0) DESC, p.name
        LIMIT %s
        """,
        (limit,),
    )
    return [dict(r) for r in cur.fetchall()]


def _fetch_transit_line(cur) -> dict[str, Any] | None:
    cur.execute(
        """
        SELECT
            pcl.id::text AS link_id,
            COALESCE(pr.price_rub, 0)::float AS price_rub,
            p.name AS product_name,
            pt.id::text AS transit_id
        FROM product_transit pt
        JOIN product_characteristic_links pcl ON pcl.id = pt.link_id AND pcl.is_active
        JOIN products p ON p.id = pcl.product_id AND p.is_active
        LEFT JOIN LATERAL (
            SELECT price_rub FROM product_prices
            WHERE link_id = pcl.id
            ORDER BY updated_at DESC NULLS LAST
            LIMIT 1
        ) pr ON true
        WHERE pt.is_available_for_preorder
        ORDER BY pt.expected_arrival_date NULLS LAST, p.name
        LIMIT 1
        """
    )
    row = cur.fetchone()
    return dict(row) if row else None


def _ensure_demo_prerequisites(cur) -> None:
    """Минимальные ссылки, если seed_demo_orders запускают отдельно."""
    cur.execute(
        """
        INSERT INTO managers (id, external_id_1c, full_name, phone, email, social_link, is_active)
        VALUES (%s, 'seed-mgr-demo', 'Анна Демо', '+7 900 000-00-01',
                'manager.demo@sva.local', 'https://t.me/sva_demo_manager', true)
        ON CONFLICT (external_id_1c) DO UPDATE SET
            full_name = EXCLUDED.full_name,
            phone = EXCLUDED.phone,
            email = EXCLUDED.email,
            social_link = EXCLUDED.social_link,
            is_active = true
        """,
        (DEMO_MANAGER_ID,),
    )
    cur.execute(
        """
        INSERT INTO clients (id, external_id_1c, name, full_name, client_type, is_active)
        VALUES (%s, 'seed-client-demo', 'ООО Демо Флорист', 'ООО Демо Флорист', 'ЮЛ', true)
        ON CONFLICT (external_id_1c) DO UPDATE SET is_active = true
        """,
        (DEMO_CLIENT_ID,),
    )
    cur.execute(
        """
        INSERT INTO clients (id, external_id_1c, name, full_name, client_type, is_active)
        VALUES (%s, 'seed-client-demo-2', 'ИП Второй Салон', 'ИП Второй Салон', 'ИП', true)
        ON CONFLICT (external_id_1c) DO UPDATE SET is_active = true
        """,
        (DEMO_CLIENT2_ID,),
    )


def _clear_demo_orders(cur) -> None:
    """Сброс истории demo: и старые тестовые заказы без позиций, и прошлый seed."""
    cur.execute("DELETE FROM orders WHERE user_id = %s", (DEMO_USER_ID,))


def _insert_order(
    cur,
    *,
    manager_id: str,
    order_id: str,
    external_id: str,
    external_number: str,
    client_id: str,
    status: str,
    order_type: str,
    total_amount: float,
    delivery_date: date,
    delivery_slot: str,
    created_at: datetime,
    comment: str | None = None,
) -> None:
    cur.execute(
        """
        INSERT INTO orders (
            id, external_id_1c, external_number_1c,
            user_id, client_id, manager_id,
            status, order_type, total_amount_rub,
            delivery_date, delivery_slot,
            manager_contact_snapshot, comment, created_at, updated_at
        ) VALUES (
            %s, %s, %s,
            %s, %s, %s,
            %s, %s, %s,
            %s, %s,
            %s::jsonb, %s, %s, %s
        )
        ON CONFLICT (id) DO UPDATE SET
            external_id_1c = EXCLUDED.external_id_1c,
            external_number_1c = EXCLUDED.external_number_1c,
            client_id = EXCLUDED.client_id,
            status = EXCLUDED.status,
            order_type = EXCLUDED.order_type,
            total_amount_rub = EXCLUDED.total_amount_rub,
            delivery_date = EXCLUDED.delivery_date,
            delivery_slot = EXCLUDED.delivery_slot,
            manager_contact_snapshot = EXCLUDED.manager_contact_snapshot,
            comment = EXCLUDED.comment,
            created_at = EXCLUDED.created_at,
            updated_at = EXCLUDED.updated_at
        """,
        (
            order_id,
            external_id,
            external_number,
            DEMO_USER_ID,
            client_id,
            manager_id,
            status,
            order_type,
            total_amount,
            delivery_date,
            delivery_slot,
            json.dumps(MANAGER_SNAPSHOT, ensure_ascii=False),
            comment,
            created_at,
            created_at,
        ),
    )


def _insert_item(
    cur,
    *,
    item_id: str,
    order_id: str,
    link_id: str,
    quantity: int,
    price_rub: float,
    is_preorder: bool = False,
    transit_id: str | None = None,
) -> None:
    cur.execute(
        """
        INSERT INTO order_items (
            id, order_id, link_id, quantity, price_rub, is_preorder, transit_id
        ) VALUES (%s, %s, %s, %s, %s, %s, %s)
        ON CONFLICT (id) DO UPDATE SET
            link_id = EXCLUDED.link_id,
            quantity = EXCLUDED.quantity,
            price_rub = EXCLUDED.price_rub,
            is_preorder = EXCLUDED.is_preorder,
            transit_id = EXCLUDED.transit_id
        """,
        (
            item_id,
            order_id,
            link_id,
            quantity,
            price_rub,
            is_preorder,
            transit_id,
        ),
    )


def _insert_status_history(
    cur,
    *,
    order_id: str,
    status: str,
    old_status: str | None,
    created_at: datetime,
    comment: str | None = None,
) -> None:
    cur.execute(
        """
        INSERT INTO order_status_history (
            order_id, status, old_status, comment, changed_by, created_at
        ) VALUES (%s, %s, %s, %s, %s, %s)
        """,
        (order_id, status, old_status, comment, DEMO_USER_ID, created_at),
    )


def _resolve_manager_id(cur) -> str:
    cur.execute(
        "SELECT id::text FROM managers WHERE external_id_1c = 'seed-mgr-demo' LIMIT 1"
    )
    row = cur.fetchone()
    return row["id"] if row else DEMO_MANAGER_ID


def seed_demo_orders(cur) -> int:
    """
    Наполняет заказы demo-пользователя для /orders и /me/stats.
    Требует импортированный каталог (link_id из БД).
    """
    _ensure_demo_prerequisites(cur)
    manager_id = _resolve_manager_id(cur)
    lines = _fetch_in_stock_lines(cur, limit=12)
    if len(lines) < 3:
        return 0

    transit = _fetch_transit_line(cur)
    _clear_demo_orders(cur)

    now = _utc_now()
    today = date.today()
    item_i = 0

    def line_at(index: int) -> dict[str, Any]:
        return lines[index % len(lines)]

    def next_item_id() -> str:
        nonlocal item_i
        iid = ITEM_IDS[item_i]
        item_i += 1
        return iid

    def calc_total(specs: list[tuple[int, int, int]]) -> float:
        total = 0.0
        for line_idx, qty, _ in specs:
            row = line_at(line_idx)
            total += float(row["price_rub"]) * qty
        return total

    def add_items(
        order_id: str,
        specs: list[tuple[int, int, int]],
        *,
        is_preorder: bool = False,
        transit_id: str | None = None,
    ) -> None:
        for line_idx, qty, _ in specs:
            row = line_at(line_idx)
            _insert_item(
                cur,
                item_id=next_item_id(),
                order_id=order_id,
                link_id=row["link_id"],
                quantity=qty,
                price_rub=float(row["price_rub"]),
                is_preorder=is_preorder,
                transit_id=transit_id,
            )

    def seed_one(
        idx: int,
        *,
        external_suffix: str,
        web_number: str,
        client_id: str,
        status: str,
        order_type: str,
        days_ago: int,
        delivery_days_after: int,
        slot: str,
        item_specs: list[tuple[int, int, int]],
        history: list[tuple[str, str | None, int, str | None]],
        comment: str | None = None,
        is_preorder: bool = False,
        transit_id: str | None = None,
    ) -> None:
        oid = ORDER_IDS[idx]
        created = now - timedelta(days=days_ago)
        delivery = today - timedelta(days=max(0, days_ago - delivery_days_after))
        total = calc_total(item_specs)
        _insert_order(
            cur,
            manager_id=manager_id,
            order_id=oid,
            external_id=f"seed-order-{external_suffix}",
            external_number=web_number,
            client_id=client_id,
            status=status,
            order_type=order_type,
            total_amount=total,
            delivery_date=delivery,
            delivery_slot=slot,
            created_at=created,
            comment=comment,
        )
        add_items(
            oid,
            item_specs,
            is_preorder=is_preorder,
            transit_id=transit_id,
        )
        for st, old, hours_after, hist_comment in history:
            _insert_status_history(
                cur,
                order_id=oid,
                status=st,
                old_status=old,
                created_at=created + timedelta(hours=hours_after),
                comment=hist_comment,
            )

    # 0 — завершённый крупный заказ (топ товаров, давняя дата)
    seed_one(
        0,
        external_suffix="001",
        web_number="WEB-2401",
        client_id=DEMO_CLIENT_ID,
        status="completed",
        order_type="regular",
        days_ago=82,
        delivery_days_after=79,
        slot="first_half",
        item_specs=[(0, 12, 0), (1, 8, 0), (2, 6, 0)],
        history=[
            ("sent_to_manager", None, 1, None),
            ("approved", "sent_to_manager", 6, "Подтверждено менеджером"),
            ("in_production", "approved", 24, None),
            ("shipped", "in_production", 48, None),
            ("completed", "shipped", 72, "Доставлено на склад клиента"),
        ],
        comment="Адрес доставки: г. Москва, Складской проезд, 12, стр. 3",
    )

    # 1 — отгружен
    seed_one(
        1,
        external_suffix="002",
        web_number="WEB-2402",
        client_id=DEMO_CLIENT_ID,
        status="shipped",
        order_type="regular",
        days_ago=48,
        delivery_days_after=45,
        slot="second_half",
        item_specs=[(3, 10, 0), (4, 5, 0)],
        history=[
            ("sent_to_manager", None, 2, None),
            ("approved", "sent_to_manager", 8, None),
            ("in_production", "approved", 20, None),
            ("shipped", "in_production", 40, None),
        ],
    )

    # 2 — в производстве (ИП)
    seed_one(
        2,
        external_suffix="003",
        web_number="WEB-2403",
        client_id=DEMO_CLIENT2_ID,
        status="in_production",
        order_type="regular",
        days_ago=21,
        delivery_days_after=18,
        slot="first_half",
        item_specs=[(5, 15, 0), (6, 10, 0)],
        history=[
            ("sent_to_manager", None, 1, None),
            ("approved", "sent_to_manager", 5, None),
            ("in_production", "approved", 12, "Сборка на складе SVA"),
        ],
        comment="Адрес доставки: г. Москва, ул. Цветочная, 5, оф. 2",
    )

    # 3 — согласован, ожидает отгрузки
    seed_one(
        3,
        external_suffix="004",
        web_number="WEB-2404",
        client_id=DEMO_CLIENT_ID,
        status="approved",
        order_type="regular",
        days_ago=30,
        delivery_days_after=27,
        slot="first_half",
        item_specs=[(0, 20, 0), (7, 8, 0)],
        history=[
            ("sent_to_manager", None, 1, None),
            ("approved", "sent_to_manager", 4, "Счёт выставлен"),
        ],
    )

    # 4 — недавно отправлен менеджеру
    seed_one(
        4,
        external_suffix="005",
        web_number="WEB-2405",
        client_id=DEMO_CLIENT_ID,
        status="sent_to_manager",
        order_type="regular",
        days_ago=5,
        delivery_days_after=2,
        slot="second_half",
        item_specs=[(8, 6, 0), (9, 4, 0)],
        history=[("sent_to_manager", None, 0, None)],
        comment="Адрес доставки: г. Москва, Складской проезд, 12, стр. 3\n\nПросьба позвонить за час.",
    )

    # 5 — отклонён
    seed_one(
        5,
        external_suffix="006",
        web_number="WEB-2406",
        client_id=DEMO_CLIENT2_ID,
        status="rejected",
        order_type="regular",
        days_ago=58,
        delivery_days_after=55,
        slot="first_half",
        item_specs=[(2, 5, 0)],
        history=[
            ("sent_to_manager", None, 1, None),
            ("rejected", "sent_to_manager", 10, "Нет остатка по выбранной ростовке"),
        ],
    )

    # 6 — недавно завершён (для orders_last_90_days >= 3)
    seed_one(
        6,
        external_suffix="007",
        web_number="WEB-2407",
        client_id=DEMO_CLIENT2_ID,
        status="completed",
        order_type="regular",
        days_ago=12,
        delivery_days_after=9,
        slot="second_half",
        item_specs=[(0, 8, 0), (1, 8, 0), (4, 6, 0)],
        history=[
            ("sent_to_manager", None, 1, None),
            ("approved", "sent_to_manager", 4, None),
            ("shipped", "approved", 24, None),
            ("completed", "shipped", 48, None),
        ],
    )

    orders_count = 7

    # 7 — предзаказ «в пути», если есть transit
    if transit:
        oid = ORDER_IDS[7]
        created = now - timedelta(days=10)
        delivery = today + timedelta(days=5)
        qty = 7
        price = float(transit["price_rub"])
        total = price * qty
        _insert_order(
            cur,
            manager_id=manager_id,
            order_id=oid,
            external_id="seed-order-008",
            external_number="WEB-2408",
            client_id=DEMO_CLIENT_ID,
            status="preorder",
            order_type="preorder",
            total_amount=total,
            delivery_date=delivery,
            delivery_slot="first_half",
            created_at=created,
            comment="Адрес доставки: г. Москва, Складской проезд, 12, стр. 3",
        )
        _insert_item(
            cur,
            item_id=ITEM_IDS[item_i],
            order_id=oid,
            link_id=transit["link_id"],
            quantity=qty,
            price_rub=price,
            is_preorder=True,
            transit_id=transit["transit_id"],
        )
        item_i += 1
        _insert_status_history(
            cur,
            order_id=oid,
            status="preorder",
            old_status=None,
            created_at=created,
            comment="Предзаказ принят",
        )
        _insert_status_history(
            cur,
            order_id=oid,
            status="sent_to_manager",
            old_status="preorder",
            created_at=created + timedelta(hours=2),
            comment=None,
        )
        orders_count = 8

    return orders_count


def main() -> None:
    import os

    import psycopg
    from psycopg.rows import dict_row

    url = os.environ.get(
        "DATABASE_URL",
        "postgresql://postgres:SvaPostgres_2026!@127.0.0.1:5433/sva",
    ).replace("postgresql+psycopg://", "postgresql://")
    with psycopg.connect(url, row_factory=dict_row) as conn:
        with conn.transaction():
            with conn.cursor() as cur:
                n = seed_demo_orders(cur)
    print(f"Demo orders seeded: {n}")


if __name__ == "__main__":
    main()
