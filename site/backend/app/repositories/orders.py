from __future__ import annotations

import json
from datetime import date
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.repositories.client_scope import orders_client_filter_sql, scope_user_param


class OrdersRepository:
    def __init__(self, db: Session, *, scope_user_id: UUID | None = None) -> None:
        self._db = db
        self._scope_user_id = scope_user_id

    def get_idempotent_order_id(
        self, user_id: UUID, idempotency_key: str
    ) -> UUID | None:
        row = self._db.execute(
            text(
                """
                SELECT order_id FROM idempotency_keys
                WHERE user_id = :uid AND idempotency_key = :key
                """
            ),
            {"uid": str(user_id), "key": idempotency_key},
        ).scalar()
        return UUID(str(row)) if row else None

    def store_idempotency(
        self, user_id: UUID, idempotency_key: str, order_id: UUID
    ) -> None:
        self._db.execute(
            text(
                """
                INSERT INTO idempotency_keys (user_id, idempotency_key, order_id)
                VALUES (:uid, :key, :oid)
                ON CONFLICT (user_id, idempotency_key) DO NOTHING
                """
            ),
            {"uid": str(user_id), "key": idempotency_key, "oid": str(order_id)},
        )

    def try_store_idempotency(
        self, user_id: UUID, idempotency_key: str, order_id: UUID
    ) -> bool:
        """INSERT ключа идемпотентности в той же транзакции что и заказ (H0-2).

        Возвращает True если вставлено, False если ключ уже существует (гонка/повтор).
        """
        row = self._db.execute(
            text(
                """
                INSERT INTO idempotency_keys (user_id, idempotency_key, order_id)
                VALUES (:uid, :key, :oid)
                ON CONFLICT (user_id, idempotency_key) DO NOTHING
                RETURNING order_id
                """
            ),
            {"uid": str(user_id), "key": idempotency_key, "oid": str(order_id)},
        ).scalar()
        return row is not None

    def get_manager_for_user(self, user_id: UUID) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT m.id, m.full_name, m.phone, m.email, m.social_link
                FROM managers m
                JOIN user_manager_links uml ON uml.manager_id = m.id
                WHERE uml.user_id = :uid AND m.is_active
                ORDER BY uml.is_default DESC, m.full_name
                LIMIT 1
                """
            ),
            {"uid": str(user_id)},
        ).mappings().first()
        return dict(row) if row else None

    def user_has_client(self, user_id: UUID, client_id: UUID) -> bool:
        found = self._db.execute(
            text(
                """
                SELECT 1 FROM user_client_links
                WHERE user_id = :uid AND client_id = :cid
                """
            ),
            {"uid": str(user_id), "cid": str(client_id)},
        ).scalar()
        return bool(found)

    def _read_scope_sql(self) -> tuple[str, dict]:
        if self._scope_user_id is None:
            return "", {}
        return f" AND {orders_client_filter_sql(order_alias='o')}", scope_user_param(
            self._scope_user_id,
        )

    def get_stock_for_link(self, link_id: UUID) -> int | None:
        row = self._db.execute(
            text(
                """
                SELECT COALESCE(st.stock_quantity, 0)::int AS stock_quantity
                FROM product_characteristic_links pcl
                LEFT JOIN LATERAL (
                    SELECT stock_quantity FROM product_stocks
                    WHERE link_id = pcl.id
                    ORDER BY updated_at DESC NULLS LAST
                    LIMIT 1
                ) st ON true
                WHERE pcl.id = :lid AND pcl.is_active
                """
            ),
            {"lid": str(link_id)},
        ).mappings().first()
        return int(row["stock_quantity"]) if row else None

    def get_in_stock_line_pricing(self, link_id: UUID) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT
                    COALESCE(pr.price_rub, 0)::float AS price_rub,
                    COALESCE(NULLIF(p.pack_quantity, 0), 25)::int AS pack_quantity
                FROM product_characteristic_links pcl
                JOIN products p ON p.id = pcl.product_id AND p.is_active
                LEFT JOIN LATERAL (
                    SELECT price_rub FROM product_prices
                    WHERE link_id = pcl.id
                    ORDER BY updated_at DESC NULLS LAST
                    LIMIT 1
                ) pr ON true
                WHERE pcl.id = :lid AND pcl.is_active
                """
            ),
            {"lid": str(link_id)},
        ).mappings().first()
        return dict(row) if row else None

    def advisory_xact_lock(self, link_id: UUID) -> None:
        """Транзакционный advisory lock по link_id (H0-1, oversell).

        Снимается автоматически при commit/rollback — нет риска залипших локов.
        Вызывать ДО чтения наличия, с сортировкой ключей — защита от deadlock.
        """
        self._db.execute(
            text("SELECT pg_advisory_xact_lock(hashtext(:k))"),
            {"k": f"order-link:{link_id}"},
        )

    def get_transit_for_link(self, link_id: UUID) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT
                    pt.id AS transit_id,
                    pt.link_id,
                    pt.max_preorder_quantity,
                    pt.is_available_for_preorder,
                    pt.price_rub::float AS price_rub,
                    GREATEST(
                        0,
                        pt.transit_quantity - COALESCE(booked.booked_qty, 0)
                    )::int AS available_quantity
                FROM product_transit pt
                LEFT JOIN LATERAL (
                    SELECT COALESCE(SUM(oi.quantity), 0)::int AS booked_qty
                    FROM order_items oi
                    JOIN orders o ON o.id = oi.order_id
                    WHERE oi.transit_id = pt.id
                      AND oi.is_preorder = true
                      AND o.status NOT IN ('canceled', 'rejected', 'draft')
                ) booked ON true
                WHERE pt.link_id = :lid AND pt.is_available_for_preorder
                  AND GREATEST(
                      0,
                      pt.transit_quantity - COALESCE(booked.booked_qty, 0)
                  ) > 0
                ORDER BY pt.expected_arrival_date
                LIMIT 1
                """
            ),
            {"lid": str(link_id)},
        ).mappings().first()
        return dict(row) if row else None

    def get_transit_by_id(self, transit_id: UUID) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT
                    pt.id AS transit_id,
                    pt.link_id,
                    pt.max_preorder_quantity,
                    pt.is_available_for_preorder,
                    pt.price_rub::float AS price_rub,
                    CASE
                        WHEN pt.max_preorder_quantity IS NOT NULL THEN LEAST(
                            GREATEST(
                                0,
                                pt.transit_quantity - COALESCE(booked.booked_qty, 0)
                            ),
                            pt.max_preorder_quantity
                        )
                        ELSE GREATEST(
                            0,
                            pt.transit_quantity - COALESCE(booked.booked_qty, 0)
                        )
                    END::int AS available_quantity
                FROM product_transit pt
                LEFT JOIN LATERAL (
                    SELECT COALESCE(SUM(oi.quantity), 0)::int AS booked_qty
                    FROM order_items oi
                    JOIN orders o ON o.id = oi.order_id
                    WHERE oi.transit_id = pt.id
                      AND oi.is_preorder = true
                      AND o.status NOT IN ('canceled', 'rejected', 'draft')
                ) booked ON true
                WHERE pt.id = :tid AND pt.is_available_for_preorder
                """
            ),
            {"tid": str(transit_id)},
        ).mappings().first()
        return dict(row) if row else None

    def list_transit_pool_by_id(self, transit_id: UUID) -> list[dict]:
        """Все доступные строки того же SKU + даты + цены (склейка заказа поставщику)."""
        rows = self._db.execute(
            text(
                """
                WITH seed AS (
                    SELECT
                        pt.link_id,
                        pt.expected_arrival_date,
                        pt.price_rub
                    FROM product_transit pt
                    WHERE pt.id = :tid
                      AND pt.is_available_for_preorder
                )
                SELECT
                    pt.id AS transit_id,
                    pt.link_id,
                    pt.max_preorder_quantity,
                    pt.is_available_for_preorder,
                    pt.price_rub::float AS price_rub,
                    pt.expected_arrival_date,
                    CASE
                        WHEN pt.max_preorder_quantity IS NOT NULL THEN LEAST(
                            GREATEST(
                                0,
                                pt.transit_quantity - COALESCE(booked.booked_qty, 0)
                            ),
                            pt.max_preorder_quantity
                        )
                        ELSE GREATEST(
                            0,
                            pt.transit_quantity - COALESCE(booked.booked_qty, 0)
                        )
                    END::int AS available_quantity
                FROM product_transit pt
                JOIN seed
                  ON pt.link_id = seed.link_id
                 AND pt.expected_arrival_date = seed.expected_arrival_date
                 AND pt.price_rub IS NOT DISTINCT FROM seed.price_rub
                LEFT JOIN LATERAL (
                    SELECT COALESCE(SUM(oi.quantity), 0)::int AS booked_qty
                    FROM order_items oi
                    JOIN orders o ON o.id = oi.order_id
                    WHERE oi.transit_id = pt.id
                      AND oi.is_preorder = true
                      AND o.status NOT IN ('canceled', 'rejected', 'draft')
                ) booked ON true
                WHERE pt.is_available_for_preorder
                ORDER BY available_quantity DESC, pt.id
                """
            ),
            {"tid": str(transit_id)},
        ).mappings().all()
        return [dict(r) for r in rows if int(r["available_quantity"]) > 0]

    def link_exists(self, link_id: UUID) -> bool:
        found = self._db.execute(
            text(
                """
                SELECT 1 FROM product_characteristic_links
                WHERE id = :lid AND is_active
                """
            ),
            {"lid": str(link_id)},
        ).scalar()
        return bool(found)

    def batch_get_in_stock_pricing(
        self, link_ids: list[UUID]
    ) -> dict[UUID, dict]:
        """Цена + pack_quantity для всех link_id одним запросом (P2-12)."""
        if not link_ids:
            return {}
        rows = self._db.execute(
            text(
                """
                SELECT
                    pcl.id AS link_id,
                    COALESCE(pr.price_rub, 0)::float AS price_rub,
                    COALESCE(NULLIF(p.pack_quantity, 0), 25)::int AS pack_quantity
                FROM product_characteristic_links pcl
                JOIN products p ON p.id = pcl.product_id AND p.is_active
                LEFT JOIN LATERAL (
                    SELECT price_rub FROM product_prices
                    WHERE link_id = pcl.id
                    ORDER BY updated_at DESC NULLS LAST
                    LIMIT 1
                ) pr ON true
                WHERE pcl.id = ANY(:ids) AND pcl.is_active
                """
            ),
            {"ids": [str(lid) for lid in link_ids]},
        ).mappings().all()
        return {UUID(str(row["link_id"])): dict(row) for row in rows}

    def batch_get_stock(self, link_ids: list[UUID]) -> dict[UUID, int]:
        """Складской остаток для всех link_id одним запросом (P2-12)."""
        if not link_ids:
            return {}
        rows = self._db.execute(
            text(
                """
                SELECT
                    pcl.id AS link_id,
                    COALESCE(st.stock_quantity, 0)::int AS stock_quantity
                FROM product_characteristic_links pcl
                LEFT JOIN LATERAL (
                    SELECT stock_quantity FROM product_stocks
                    WHERE link_id = pcl.id
                    ORDER BY updated_at DESC NULLS LAST
                    LIMIT 1
                ) st ON true
                WHERE pcl.id = ANY(:ids) AND pcl.is_active
                """
            ),
            {"ids": [str(lid) for lid in link_ids]},
        ).mappings().all()
        return {UUID(str(row["link_id"])): int(row["stock_quantity"]) for row in rows}

    def create_order(
        self,
        *,
        user_id: UUID,
        client_id: UUID,
        manager_id: UUID | None,
        status: str,
        order_type: str,
        total_amount_rub: float,
        delivery_date: date,
        delivery_type: str,
        delivery_slot: str | None,
        delivery_address: str,
        comment: str | None,
        manager_contact_snapshot: dict,
    ) -> UUID:
        row = self._db.execute(
            text(
                """
                INSERT INTO orders (
                    user_id, client_id, manager_id, status, order_type,
                    total_amount_rub, delivery_date, delivery_type, delivery_slot,
                    delivery_address, manager_contact_snapshot, comment
                ) VALUES (
                    :uid, :cid, :mid, :status, :otype,
                    :total, :ddate, :dtype, :dslot,
                    :daddr, CAST(:snapshot AS jsonb), :comment
                )
                RETURNING id
                """
            ),
            {
                "uid": str(user_id),
                "cid": str(client_id),
                "mid": str(manager_id) if manager_id else None,
                "status": status,
                "otype": order_type,
                "total": total_amount_rub,
                "ddate": delivery_date,
                "dtype": delivery_type,
                "dslot": delivery_slot,
                "daddr": delivery_address,
                "snapshot": json.dumps(manager_contact_snapshot),
                "comment": comment,
            },
        ).scalar()
        return UUID(str(row))

    def add_order_item(
        self,
        *,
        order_id: UUID,
        link_id: UUID,
        quantity: int,
        price_rub: object,
        is_preorder: bool,
        transit_id: UUID | None = None,
    ) -> None:
        self._db.execute(
            text(
                """
                INSERT INTO order_items (
                    order_id, link_id, quantity, price_rub, is_preorder, transit_id
                ) VALUES (:oid, :lid, :qty, :price, :pre, :tid)
                """
            ),
            {
                "oid": str(order_id),
                "lid": str(link_id),
                "qty": quantity,
                "price": price_rub,
                "pre": is_preorder,
                "tid": str(transit_id) if transit_id else None,
            },
        )

    def append_status_history(
        self,
        *,
        order_id: UUID,
        status: str,
        old_status: str | None,
        comment: str | None,
        changed_by: UUID | None,
        details_json: dict | None = None,
    ) -> None:
        self._db.execute(
            text(
                """
                INSERT INTO order_status_history (
                    order_id, status, old_status, comment, changed_by, details_json
                ) VALUES (:oid, :status, :old, :comment, :by, CAST(:details AS jsonb))
                """
            ),
            {
                "oid": str(order_id),
                "status": status,
                "old": old_status,
                "comment": comment,
                "by": str(changed_by) if changed_by else None,
                "details": (
                    json.dumps(details_json, default=str)
                    if details_json is not None
                    else None
                ),
            },
        )

    def list_order_items(self, order_id: UUID) -> list[dict]:
        scope_sql, scope_params = self._read_scope_sql()
        rows = self._db.execute(
            text(
                f"""
                SELECT
                    oi.link_id,
                    oi.quantity,
                    oi.price_rub,
                    oi.total_rub AS line_total_rub,
                    oi.is_preorder,
                    p.name AS product_name,
                    ch.name AS characteristic_name,
                    ch.growth_cm,
                    ch.size
                FROM order_items oi
                JOIN orders o ON o.id = oi.order_id
                JOIN product_characteristic_links pcl ON pcl.id = oi.link_id
                JOIN products p ON p.id = pcl.product_id
                JOIN characteristics ch ON ch.id = pcl.characteristic_id
                WHERE oi.order_id = :oid
                {scope_sql}
                ORDER BY oi.created_at, p.name
                """
            ),
            {"oid": str(order_id), **scope_params},
        ).mappings().all()
        return [dict(r) for r in rows]

    def get_order(self, order_id: UUID) -> dict | None:
        scope_sql, scope_params = self._read_scope_sql()
        row = self._db.execute(
            text(
                f"""
                SELECT
                    o.id, o.external_id_1c, o.external_number_1c, o.status, o.order_type,
                    o.final_amount_rub, o.delivery_date, o.delivery_type, o.delivery_slot,
                    o.created_at, o.client_id, c.name AS client_name,
                    o.delivery_address, o.manager_contact_snapshot, o.comment
                FROM orders o
                LEFT JOIN clients c ON c.id = o.client_id
                WHERE o.id = :oid
                {scope_sql}
                """
            ),
            {"oid": str(order_id), **scope_params},
        ).mappings().first()
        return dict(row) if row else None

    def list_orders(self, *, limit: int = 50, offset: int = 0) -> list[dict]:
        scope_sql, scope_params = self._read_scope_sql()
        rows = self._db.execute(
            text(
                f"""
                SELECT
                    o.id, o.external_id_1c, o.external_number_1c, o.status, o.order_type,
                    o.final_amount_rub, o.delivery_date, o.delivery_type, o.delivery_slot,
                    o.created_at, o.client_id, c.name AS client_name,
                    o.manager_contact_snapshot,
                    EXISTS (
                        SELECT 1
                        FROM order_status_history h
                        WHERE h.order_id = o.id
                          AND h.details_json IS NOT NULL
                          AND jsonb_typeof(h.details_json->'changes') = 'array'
                          AND jsonb_array_length(h.details_json->'changes') > 0
                    ) AS has_changes
                FROM orders o
                LEFT JOIN clients c ON c.id = o.client_id
                WHERE TRUE
                {scope_sql}
                ORDER BY o.created_at DESC
                LIMIT :limit OFFSET :offset
                """
            ),
            {**scope_params, "limit": limit, "offset": offset},
        ).mappings().all()
        return [dict(r) for r in rows]

    def list_status_history(self, order_id: UUID) -> list[dict]:
        scope_sql, scope_params = self._read_scope_sql()
        rows = self._db.execute(
            text(
                f"""
                SELECT h.status, h.old_status, h.comment, h.created_at, h.details_json
                FROM order_status_history h
                JOIN orders o ON o.id = h.order_id
                WHERE h.order_id = :oid
                {scope_sql}
                ORDER BY h.created_at ASC, h.id ASC
                """
            ),
            {"oid": str(order_id), **scope_params},
        ).mappings().all()
        return [dict(r) for r in rows]

    def update_status(
        self,
        order_id: UUID,
        *,
        new_status: str,
        comment: str | None,
    ) -> None:
        self._db.execute(
            text(
                """
                UPDATE orders SET status = :status, updated_at = NOW()
                WHERE id = :oid
                """
            ),
            {"status": new_status, "oid": str(order_id)},
        )
        if comment:
            self._db.execute(
                text("UPDATE orders SET comment = :c WHERE id = :oid"),
                {"c": comment, "oid": str(order_id)},
            )

    def apply_sync_response(
        self,
        order_id: UUID,
        *,
        status: str,
        external_id_1c: str | None,
        external_number_1c: str | None,
        final_amount_rub: float | None,
        manager_comment: str | None = None,
    ) -> None:
        # manager_comment is stored only in order_status_history / details_json —
        # never overwrite the buyer's orders.comment.
        _ = manager_comment

        set_parts = [
            "status = :status",
            "external_id_1c = COALESCE(:ext_id, external_id_1c)",
            "external_number_1c = COALESCE(:ext_no, external_number_1c)",
            "updated_at = NOW()",
        ]
        params: dict[str, object] = {
            "oid": str(order_id),
            "status": status,
            "ext_id": external_id_1c,
            "ext_no": external_number_1c,
        }
        if final_amount_rub is not None:
            set_parts.insert(
                3,
                "discount_amount_rub = GREATEST(total_amount_rub - :final_amount, 0)",
            )
            params["final_amount"] = final_amount_rub

        sql = f"UPDATE orders SET {', '.join(set_parts)} WHERE id = :oid"
        self._db.execute(text(sql), params)

    def get_order_for_1c_sync(self, order_id: UUID) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT
                    o.id,
                    o.status,
                    o.order_type,
                    o.client_id,
                    c.name AS client_name,
                    c.inn AS client_inn,
                    o.delivery_date,
                    o.delivery_slot,
                    o.delivery_type,
                    o.delivery_address,
                    o.comment
                FROM orders o
                LEFT JOIN clients c ON c.id = o.client_id
                WHERE o.id = :oid
                """
            ),
            {"oid": str(order_id)},
        ).mappings().first()
        if not row:
            return None

        item_rows = self._db.execute(
            text(
                """
                SELECT
                    oi.link_id,
                    p.external_id_1c AS product_external_id_1c,
                    p.name AS product_name,
                    ch.external_id_1c AS characteristic_external_id_1c,
                    ch.name AS characteristic_name,
                    ch.growth_cm,
                    ch.size,
                    oi.quantity,
                    oi.price_rub,
                    oi.is_preorder
                FROM order_items oi
                JOIN product_characteristic_links pcl ON pcl.id = oi.link_id
                JOIN products p ON p.id = pcl.product_id
                JOIN characteristics ch ON ch.id = pcl.characteristic_id
                WHERE oi.order_id = :oid
                ORDER BY oi.created_at, oi.id
                """
            ),
            {"oid": str(order_id)},
        ).mappings().all()

        payload = dict(row)
        items: list[dict] = []
        for item in item_rows:
            line = dict(item)
            line["product_name"] = str(line.get("product_name") or "").strip()
            ch_ext = line.get("characteristic_external_id_1c")
            line["characteristic_external_id_1c"] = (
                str(ch_ext).strip() if ch_ext is not None else None
            )
            ch_name = str(line.get("characteristic_name") or "").strip()
            line["characteristic_name"] = ch_name or None
            items.append(line)
        payload["items"] = items
        return payload
