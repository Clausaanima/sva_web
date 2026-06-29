from __future__ import annotations

import json
from datetime import date
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.orm import Session


class OrdersRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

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

    def get_transit_for_link(self, link_id: UUID) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT
                    pt.id AS transit_id,
                    pt.max_preorder_quantity,
                    pt.is_available_for_preorder
                FROM product_transit pt
                WHERE pt.link_id = :lid AND pt.is_available_for_preorder
                ORDER BY pt.expected_arrival_date
                LIMIT 1
                """
            ),
            {"lid": str(link_id)},
        ).mappings().first()
        return dict(row) if row else None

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
        comment: str | None,
        manager_contact_snapshot: dict,
    ) -> UUID:
        row = self._db.execute(
            text(
                """
                INSERT INTO orders (
                    user_id, client_id, manager_id, status, order_type,
                    total_amount_rub, delivery_date, delivery_type, delivery_slot,
                    manager_contact_snapshot, comment
                ) VALUES (
                    :uid, :cid, :mid, :status, :otype,
                    :total, :ddate, :dtype, :dslot,
                    CAST(:snapshot AS jsonb), :comment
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
        price_rub: float,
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
    ) -> None:
        self._db.execute(
            text(
                """
                INSERT INTO order_status_history (
                    order_id, status, old_status, comment, changed_by
                ) VALUES (:oid, :status, :old, :comment, :by)
                """
            ),
            {
                "oid": str(order_id),
                "status": status,
                "old": old_status,
                "comment": comment,
                "by": str(changed_by) if changed_by else None,
            },
        )

    def list_order_items(self, order_id: UUID) -> list[dict]:
        rows = self._db.execute(
            text(
                """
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
                JOIN product_characteristic_links pcl ON pcl.id = oi.link_id
                JOIN products p ON p.id = pcl.product_id
                JOIN characteristics ch ON ch.id = pcl.characteristic_id
                WHERE oi.order_id = :oid
                ORDER BY oi.created_at, p.name
                """
            ),
            {"oid": str(order_id)},
        ).mappings().all()
        return [dict(r) for r in rows]

    def get_order(self, order_id: UUID) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT
                    o.id, o.external_id_1c, o.external_number_1c, o.status, o.order_type,
                    o.final_amount_rub, o.delivery_date, o.delivery_type, o.delivery_slot,
                    o.created_at, o.client_id, c.name AS client_name,
                    o.manager_contact_snapshot, o.comment
                FROM orders o
                LEFT JOIN clients c ON c.id = o.client_id
                WHERE o.id = :oid
                """
            ),
            {"oid": str(order_id)},
        ).mappings().first()
        return dict(row) if row else None

    def list_orders(self) -> list[dict]:
        rows = self._db.execute(
            text(
                """
                SELECT
                    o.id, o.external_id_1c, o.external_number_1c, o.status, o.order_type,
                    o.final_amount_rub, o.delivery_date, o.delivery_type, o.delivery_slot,
                    o.created_at, o.client_id, c.name AS client_name,
                    o.manager_contact_snapshot
                FROM orders o
                LEFT JOIN clients c ON c.id = o.client_id
                ORDER BY o.created_at DESC
                """
            ),
        ).mappings().all()
        return [dict(r) for r in rows]

    def list_status_history(self, order_id: UUID) -> list[dict]:
        rows = self._db.execute(
            text(
                """
                SELECT status, old_status, comment, created_at, details_json
                FROM order_status_history
                WHERE order_id = :oid
                ORDER BY created_at ASC, id ASC
                """
            ),
            {"oid": str(order_id)},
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
