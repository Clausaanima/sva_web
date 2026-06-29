from __future__ import annotations

import re
from datetime import date
from uuid import UUID

from sqlalchemy.orm import Session

from app.core.database import set_rls_user
from app.domain.order_status import validate_web_transition
from app.domain.user_context import CurrentUser
from app.repositories.orders import OrdersRepository
from app.schemas.orders import (
    CreateOrderRequest,
    ManagerContactOut,
    OrderChangeItemOut,
    OrderLineOut,
    OrderOut,
    OrderStatusHistoryEntry,
    OrderStatusUpdateRequest,
)


def _variant_label(row: dict) -> str | None:
    parts: list[str] = []
    if row.get("growth_cm") is not None:
        parts.append(f"L{row['growth_cm']}")
    if row.get("size"):
        parts.append(str(row["size"]))
    if parts:
        return " · ".join(parts)
    name = row.get("characteristic_name")
    if name and name.strip():
        return str(name).strip()
    return None


def _lines_from_rows(rows: list[dict]) -> list[OrderLineOut]:
    return [
        OrderLineOut(
            link_id=row["link_id"],
            product_name=row["product_name"],
            variant_label=_variant_label(row),
            quantity=int(row["quantity"]),
            price_rub=float(row["price_rub"]),
            line_total_rub=float(row["line_total_rub"]),
            is_preorder=bool(row.get("is_preorder")),
        )
        for row in rows
    ]


class OrdersError(Exception):
    def __init__(self, code: str, message: str, subcode: str | None = None) -> None:
        self.code = code
        self.message = message
        self.subcode = subcode
        super().__init__(message)


def _phone_digits(phone: str | None) -> str:
    if not phone:
        return ""
    return re.sub(r"\D", "", phone)


def _build_order_comment(
    delivery_address: str,
    comment: str | None,
    *,
    delivery_type: str = "standard",
) -> str | None:
    parts: list[str] = [f"Адрес доставки: {delivery_address.strip()}"]
    if delivery_type == "express":
        parts.append(
            "Экспресс-сбор и доставка 2–3 ч. Доплата согласуется с менеджером."
        )
    if comment and comment.strip():
        parts.append(comment.strip())
    return "\n\n".join(parts)


def build_manager_contact(
    manager: dict, order_id: UUID | None = None
) -> ManagerContactOut:
    phone = manager.get("phone")
    digits = _phone_digits(phone)
    social = (manager.get("social_link") or "").strip()
    telegram_url = social if social.startswith("http") else None
    if not telegram_url and digits:
        telegram_url = f"https://t.me/+{digits}"
    whatsapp_url = f"https://wa.me/{digits}" if digits else None
    return ManagerContactOut(
        order_id=order_id,
        manager_name=manager["full_name"],
        telegram_url=telegram_url,
        whatsapp_url=whatsapp_url,
        phone=phone,
    )


def _snapshot_from_contact(contact: ManagerContactOut) -> dict:
    return {
        "manager_name": contact.manager_name,
        "telegram_url": contact.telegram_url,
        "whatsapp_url": contact.whatsapp_url,
        "phone": contact.phone,
    }


def _changes_from_history(rows: list[dict]) -> list[OrderChangeItemOut]:
    changes: list[OrderChangeItemOut] = []
    for row in rows:
        details = row.get("details_json")
        if isinstance(details, str):
            import json

            try:
                details = json.loads(details)
            except json.JSONDecodeError:
                details = None
        if not isinstance(details, dict):
            continue
        raw = details.get("changes")
        if not isinstance(raw, list):
            continue
        for item in raw:
            if not isinstance(item, dict) or not item.get("type"):
                continue
            changes.append(
                OrderChangeItemOut(
                    type=str(item["type"]),
                    item_name=item.get("item_name"),
                    old_value=item.get("old_value"),
                    new_value=item.get("new_value"),
                    reason=item.get("reason"),
                )
            )
    return changes


def _history_entries(rows: list[dict]) -> list[OrderStatusHistoryEntry]:
    return [
        OrderStatusHistoryEntry(
            status=row["status"],
            old_status=row.get("old_status"),
            comment=row.get("comment"),
            created_at=row.get("created_at"),
        )
        for row in rows
    ]


def _row_to_order(row: dict) -> OrderOut:
    snapshot = row.get("manager_contact_snapshot")
    contact = None
    if snapshot:
        if isinstance(snapshot, str):
            import json

            snapshot = json.loads(snapshot)
        contact = ManagerContactOut(
            order_id=row["id"],
            manager_name=snapshot.get("manager_name", ""),
            telegram_url=snapshot.get("telegram_url"),
            whatsapp_url=snapshot.get("whatsapp_url"),
            phone=snapshot.get("phone"),
        )
    return OrderOut(
        id=row["id"],
        external_id_1c=row.get("external_id_1c"),
        external_number_1c=row.get("external_number_1c"),
        status=row["status"],
        order_type=row["order_type"],
        final_amount_rub=float(row["final_amount_rub"]),
        delivery_date=row.get("delivery_date"),
        delivery_type=row.get("delivery_type") or "standard",
        delivery_slot=row.get("delivery_slot"),
        created_at=row.get("created_at"),
        client_id=row.get("client_id"),
        client_name=row.get("client_name"),
        manager_contact=contact,
        comment=row.get("comment"),
    )


class OrdersService:
    def __init__(
        self,
        db: Session,
        admin_db: Session | None = None,
        *,
        user_id: UUID | None = None,
    ) -> None:
        self._db = db
        self._admin_db = admin_db or db
        self._repo = OrdersRepository(db)
        self._admin_repo = OrdersRepository(self._admin_db)
        self._user_id = user_id
        if user_id is not None:
            set_rls_user(db, user_id)

    def create_order(
        self,
        user: CurrentUser,
        body: CreateOrderRequest,
        idempotency_key: str | None,
    ) -> OrderOut:
        if idempotency_key:
            existing = self._admin_repo.get_idempotent_order_id(
                user.id, idempotency_key
            )
            if existing:
                row = self._repo.get_order(existing)
                if row:
                    return _row_to_order(row)

        if not self._repo.user_has_client(user.id, body.client_id):
            raise OrdersError(
                "FORBIDDEN",
                "Client is not linked to current user",
                subcode="CLIENT_SCOPE_DENIED",
            )

        if body.delivery_type == "standard":
            if body.delivery_slot not in ("first_half", "second_half"):
                raise OrdersError(
                    "VALIDATION_ERROR",
                    "delivery_slot is required for standard delivery",
                    subcode="DELIVERY_SLOT_REQUIRED",
                )
        elif body.delivery_slot is not None:
            raise OrdersError(
                "VALIDATION_ERROR",
                "delivery_slot must not be set for express delivery",
                subcode="DELIVERY_SLOT_NOT_ALLOWED",
            )

        item_transit: list[tuple] = []
        for item in body.items:
            if not self._repo.link_exists(item.link_id):
                raise OrdersError(
                    "VALIDATION_ERROR",
                    f"Product link not found: {item.link_id}",
                    subcode="LINK_NOT_FOUND",
                )
            if item.is_preorder:
                transit = self._repo.get_transit_for_link(item.link_id)
                if not transit:
                    raise OrdersError(
                        "VALIDATION_ERROR",
                        "Link is not available for preorder",
                        subcode="TRANSIT_NOT_AVAILABLE",
                    )
                max_qty = transit.get("max_preorder_quantity")
                if max_qty is not None and item.quantity > int(max_qty):
                    raise OrdersError(
                        "VALIDATION_ERROR",
                        f"Quantity exceeds max preorder ({max_qty})",
                        subcode="PREORDER_QUANTITY_EXCEEDED",
                    )
                item_transit.append((item, UUID(str(transit["transit_id"]))))
            else:
                stock = self._repo.get_stock_for_link(item.link_id)
                if stock is None:
                    raise OrdersError(
                        "VALIDATION_ERROR",
                        f"Product link not found: {item.link_id}",
                        subcode="LINK_NOT_FOUND",
                    )
                if item.quantity > stock:
                    raise OrdersError(
                        "VALIDATION_ERROR",
                        f"Quantity exceeds stock ({stock})",
                        subcode="STOCK_QUANTITY_EXCEEDED",
                    )
                item_transit.append((item, None))

        has_preorder = any(i.is_preorder for i in body.items)
        has_regular = any(not i.is_preorder for i in body.items)
        if has_preorder and has_regular:
            raise OrdersError(
                "VALIDATION_ERROR",
                "Cannot mix in-stock and transit items in one order",
                subcode="MIXED_ORDER_TYPES_NOT_ALLOWED",
            )
        if body.delivery_type == "express":
            if has_preorder:
                raise OrdersError(
                    "VALIDATION_ERROR",
                    "Express delivery is not available for preorder",
                    subcode="EXPRESS_PREORDER_NOT_ALLOWED",
                )
            if body.delivery_date != date.today():
                raise OrdersError(
                    "VALIDATION_ERROR",
                    "Express delivery must be scheduled for today",
                    subcode="EXPRESS_DATE_INVALID",
                )
        elif body.delivery_date <= date.today():
            raise OrdersError(
                "VALIDATION_ERROR",
                "Standard delivery is available from tomorrow",
                subcode="DELIVERY_DATE_TOO_EARLY",
            )

        order_type = "preorder" if has_preorder else "regular"
        status = "preorder" if has_preorder else "sent_to_manager"

        manager_row = self._repo.get_manager_for_user(user.id)
        if not manager_row:
            raise OrdersError(
                "NOT_FOUND",
                "No manager assigned to user",
                subcode="MANAGER_NOT_FOUND",
            )
        manager_id = UUID(str(manager_row["id"]))
        contact = build_manager_contact(manager_row)
        snapshot = _snapshot_from_contact(contact)

        total = sum(i.quantity * i.price_rub for i in body.items)
        comment = _build_order_comment(
            body.delivery_address,
            body.comment,
            delivery_type=body.delivery_type,
        )
        order_id = self._repo.create_order(
            user_id=user.id,
            client_id=body.client_id,
            manager_id=manager_id,
            status=status,
            order_type=order_type,
            total_amount_rub=total,
            delivery_date=body.delivery_date,
            delivery_type=body.delivery_type,
            delivery_slot=body.delivery_slot,
            comment=comment,
            manager_contact_snapshot=snapshot,
        )
        for item, transit_id in item_transit:
            self._repo.add_order_item(
                order_id=order_id,
                link_id=item.link_id,
                quantity=item.quantity,
                price_rub=item.price_rub,
                is_preorder=item.is_preorder,
                transit_id=transit_id,
            )
        self._repo.append_status_history(
            order_id=order_id,
            status=status,
            old_status=None,
            comment=body.comment,
            changed_by=user.id,
        )
        self._db.commit()
        if idempotency_key:
            self._admin_repo.store_idempotency(user.id, idempotency_key, order_id)
            self._admin_db.commit()
        set_rls_user(self._db, user.id)
        row = self._repo.get_order(order_id)
        if not row:
            raise OrdersError(
                "INTERNAL_ERROR",
                "Order was created but could not be loaded",
                subcode="ORDER_LOAD_FAILED",
            )
        out = _row_to_order(row)
        out.manager_contact = build_manager_contact(manager_row, order_id)
        return out

    def list_orders(self) -> list[OrderOut]:
        return [_row_to_order(r) for r in self._repo.list_orders()]

    def get_order(self, order_id: UUID) -> OrderOut:
        row = self._repo.get_order(order_id)
        if not row:
            raise OrdersError(
                "NOT_FOUND",
                "Order not found",
                subcode="ORDER_NOT_FOUND",
            )
        out = _row_to_order(row)
        item_rows = self._repo.list_order_items(order_id)
        out.items = _lines_from_rows(item_rows)
        history_rows = self._repo.list_status_history(order_id)
        out.status_history = _history_entries(history_rows)
        out.changes = _changes_from_history(history_rows)
        return out

    def get_manager_contact(self, order_id: UUID) -> ManagerContactOut:
        row = self._repo.get_order(order_id)
        if not row:
            raise OrdersError(
                "NOT_FOUND",
                "Order not found",
                subcode="ORDER_NOT_FOUND",
            )
        snapshot = row.get("manager_contact_snapshot")
        if snapshot:
            if isinstance(snapshot, str):
                import json

                snapshot = json.loads(snapshot)
            return ManagerContactOut(
                order_id=order_id,
                manager_name=snapshot.get("manager_name", ""),
                telegram_url=snapshot.get("telegram_url"),
                whatsapp_url=snapshot.get("whatsapp_url"),
                phone=snapshot.get("phone"),
            )
        raise OrdersError(
            "NOT_FOUND",
            "Manager contact not found for order",
            subcode="MANAGER_CONTACT_NOT_FOUND",
        )

    def update_status(
        self,
        user: CurrentUser,
        order_id: UUID,
        body: OrderStatusUpdateRequest,
    ) -> OrderOut:
        row = self._repo.get_order(order_id)
        if not row:
            raise OrdersError(
                "NOT_FOUND",
                "Order not found",
                subcode="ORDER_NOT_FOUND",
            )
        from_status = row["status"]
        subcode = validate_web_transition(
            from_status,
            body.status,
            order_type=row["order_type"],
        )
        if subcode:
            code = (
                "ORDER_STATUS_CONFLICT"
                if subcode.startswith("ONEC_") or subcode == "TERMINAL_STATUS_LOCKED"
                else "VALIDATION_ERROR"
            )
            raise OrdersError(
                code,
                "Status transition is not allowed",
                subcode=subcode,
            )
        if body.status == from_status:
            return _row_to_order(row)
        self._repo.update_status(order_id, new_status=body.status, comment=body.comment)
        self._repo.append_status_history(
            order_id=order_id,
            status=body.status,
            old_status=from_status,
            comment=body.comment,
            changed_by=user.id,
        )
        self._db.commit()
        set_rls_user(self._db, user.id)
        updated = self._repo.get_order(order_id)
        if not updated:
            raise OrdersError(
                "INTERNAL_ERROR",
                "Order was updated but could not be loaded",
                subcode="ORDER_LOAD_FAILED",
            )
        return _row_to_order(updated)
