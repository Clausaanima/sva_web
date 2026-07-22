from __future__ import annotations

import re
from datetime import date
from decimal import Decimal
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
    OrderSyncLineOut,
    OrderSyncResponseIn,
)
from app.services.orders_1c_queue_service import Order1cQueueError, enqueue_order_for_1c
from app.services.sync_1c_http_service import Sync1cHttpService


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
    from decimal import Decimal

    return [
        OrderLineOut(
            link_id=row["link_id"],
            product_name=row["product_name"],
            variant_label=_variant_label(row),
            quantity=int(row["quantity"]),
            price_rub=Decimal(str(row["price_rub"] or 0)),
            line_total_rub=Decimal(str(row["line_total_rub"] or 0)),
            is_preorder=bool(row.get("is_preorder")),
            is_canceled=bool(row.get("is_canceled")),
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


_LEGACY_ADDRESS_PREFIX = "Адрес доставки:"


def _build_order_comment(
    comment: str | None,
    *,
    delivery_type: str = "standard",
) -> str | None:
    parts: list[str] = []
    if delivery_type == "express":
        parts.append(
            "Экспресс-сбор и доставка 2–3 ч. Доплата согласуется с менеджером."
        )
    if comment and comment.strip():
        parts.append(comment.strip())
    return "\n\n".join(parts) if parts else None


def _parse_legacy_delivery_address(comment: str | None) -> str | None:
    if not comment:
        return None
    text = comment.strip()
    if not text.startswith(_LEGACY_ADDRESS_PREFIX):
        return None
    rest = text[len(_LEGACY_ADDRESS_PREFIX) :].lstrip()
    if "\n\n" in rest:
        address, _ = rest.split("\n\n", 1)
        return address.strip() or None
    return rest.strip() or None


def _strip_legacy_address_from_comment(comment: str | None) -> str | None:
    if not comment:
        return None
    text = comment.strip()
    if not text.startswith(_LEGACY_ADDRESS_PREFIX):
        return text or None
    rest = text[len(_LEGACY_ADDRESS_PREFIX) :].lstrip()
    if "\n\n" in rest:
        _, remainder = rest.split("\n\n", 1)
        return remainder.strip() or None
    return None


def _resolve_order_address_and_comment(row: dict) -> tuple[str | None, str | None]:
    stored_address = row.get("delivery_address")
    if isinstance(stored_address, str) and stored_address.strip():
        comment = row.get("comment")
        clean_comment = (
            comment.strip() if isinstance(comment, str) and comment.strip() else None
        )
        return stored_address.strip(), clean_comment
    comment = row.get("comment")
    comment_text = comment if isinstance(comment, str) else None
    parsed = _parse_legacy_delivery_address(comment_text)
    if parsed:
        return parsed, _strip_legacy_address_from_comment(comment_text)
    return None, comment_text.strip() if comment_text and comment_text.strip() else None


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


def _prices_match(client_price: object, server_price: object) -> bool:
    """Сравнивает цены до двух знаков включительно (H0-3: Decimal-безопасно)."""
    from decimal import ROUND_HALF_UP, Decimal

    q = Decimal("0.01")
    return Decimal(str(client_price)).quantize(q, rounding=ROUND_HALF_UP) == Decimal(
        str(server_price)
    ).quantize(q, rounding=ROUND_HALF_UP)


def _validate_item_pack_quantity(quantity: int, pack_quantity: int) -> bool:
    pack = max(1, int(pack_quantity))
    return quantity > 0 and quantity % pack == 0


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


def _sync_lines_from_history(rows: list[dict]) -> list[OrderSyncLineOut]:
    for row in reversed(rows):
        details = row.get("details_json")
        if isinstance(details, str):
            import json

            try:
                details = json.loads(details)
            except json.JSONDecodeError:
                details = None
        if not isinstance(details, dict):
            continue
        raw = details.get("items_snapshot")
        if not isinstance(raw, list):
            continue
        lines: list[OrderSyncLineOut] = []
        for item in raw:
            if not isinstance(item, dict):
                continue
            lines.append(
                OrderSyncLineOut(
                    link_id=item.get("link_id"),
                    product_name=str(item.get("product_name") or ""),
                    quantity=int(item.get("quantity") or 0),
                    price_rub=Decimal(str(item.get("price_rub") or 0)),
                    line_total_rub=Decimal(str(item.get("line_total_rub") or 0)),
                    is_preorder=bool(item.get("is_preorder")),
                    is_canceled=bool(item.get("is_canceled")),
                )
            )
        if lines:
            return lines
    return []


def _manager_comment_from_history(rows: list[dict]) -> str | None:
    for row in reversed(rows):
        if row.get("status") == "rejected":
            comment = row.get("comment")
            if isinstance(comment, str) and comment.strip():
                return comment.strip()
        details = row.get("details_json")
        if isinstance(details, str):
            import json

            try:
                details = json.loads(details)
            except json.JSONDecodeError:
                details = None
        if isinstance(details, dict):
            raw = details.get("manager_comment")
            if isinstance(raw, str) and raw.strip():
                return raw.strip()
    return None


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
    delivery_address, comment = _resolve_order_address_and_comment(row)
    return OrderOut(
        id=row["id"],
        external_id_1c=row.get("external_id_1c"),
        external_number_1c=row.get("external_number_1c"),
        status=row["status"],
        order_type=row["order_type"],
        final_amount_rub=Decimal(str(row["final_amount_rub"] or 0)),
        delivery_date=row.get("delivery_date"),
        delivery_type=row.get("delivery_type") or "standard",
        delivery_slot=row.get("delivery_slot"),
        created_at=row.get("created_at"),
        client_id=row.get("client_id"),
        client_name=row.get("client_name"),
        manager_contact=contact,
        delivery_address=delivery_address,
        comment=comment,
        has_changes=bool(row.get("has_changes")),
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
        self._repo = OrdersRepository(db, scope_user_id=user_id)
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

        # P2-12: batch-fetch pricing и stock до цикла — 2 запроса вместо 2N.
        all_link_ids = [item.link_id for item in body.items]

        # H0-1: advisory lock на каждый link_id до чтения наличия.
        # Сортировка детерминирована — исключает deadlock при пересекающихся корзинах.
        for lock_id in sorted({lid for lid in all_link_ids}, key=str):
            self._repo.advisory_xact_lock(lock_id)

        pricing_map = self._repo.batch_get_in_stock_pricing(all_link_ids)
        stock_map = self._repo.batch_get_stock(all_link_ids)

        item_transit: list[tuple] = []
        for item in body.items:
            pricing = pricing_map.get(item.link_id)
            if not pricing:
                raise OrdersError(
                    "VALIDATION_ERROR",
                    f"Product link not found: {item.link_id}",
                    subcode="LINK_NOT_FOUND",
                )
            pack_qty = max(1, int(pricing["pack_quantity"]))
            if not _validate_item_pack_quantity(item.quantity, pack_qty):
                raise OrdersError(
                    "VALIDATION_ERROR",
                    f"Quantity must be a multiple of pack size ({pack_qty})",
                    subcode="PACK_QUANTITY_INVALID",
                )
            transit_id: UUID | None = None
            allocations: list[tuple[UUID | None, int]] = []
            if item.is_preorder:
                if item.transit_id is not None:
                    transit = self._repo.get_transit_by_id(item.transit_id)
                    if not transit:
                        raise OrdersError(
                            "VALIDATION_ERROR",
                            "Transit shipment not found or unavailable",
                            subcode="TRANSIT_NOT_FOUND",
                        )
                    if str(transit["link_id"]) != str(item.link_id):
                        raise OrdersError(
                            "VALIDATION_ERROR",
                            "transit_id does not match link_id",
                            subcode="TRANSIT_LINK_MISMATCH",
                        )
                else:
                    transit = self._repo.get_transit_for_link(item.link_id)
                    if not transit:
                        raise OrdersError(
                            "VALIDATION_ERROR",
                            "Link is not available for preorder",
                            subcode="TRANSIT_NOT_AVAILABLE",
                        )
                pool = self._repo.list_transit_pool_by_id(
                    UUID(str(transit["transit_id"]))
                )
                if not pool:
                    pool = [transit]
                available = sum(int(p.get("available_quantity") or 0) for p in pool)
                if item.quantity > available:
                    raise OrdersError(
                        "VALIDATION_ERROR",
                        f"Quantity exceeds available transit ({available})",
                        subcode="PREORDER_QUANTITY_EXCEEDED",
                    )
                server_price = Decimal(str(transit.get("price_rub") or 0))
                selected_tid = str(transit["transit_id"])
                ordered_pool = [p for p in pool if str(p["transit_id"]) == selected_tid] + [
                    p for p in pool if str(p["transit_id"]) != selected_tid
                ]
                remaining = item.quantity
                for part in ordered_pool:
                    if remaining <= 0:
                        break
                    take = min(remaining, int(part.get("available_quantity") or 0))
                    if take <= 0:
                        continue
                    allocations.append((UUID(str(part["transit_id"])), take))
                    remaining -= take
                transit_id = UUID(str(transit["transit_id"]))
            else:
                stock = stock_map.get(item.link_id)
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
                server_price = Decimal(str(pricing["price_rub"]))
                allocations = [(None, item.quantity)]
            if not _prices_match(item.price_rub, server_price):
                raise OrdersError(
                    "VALIDATION_ERROR",
                    "Submitted price does not match catalog price",
                    subcode="PRICE_MISMATCH",
                )
            item_transit.append((item, transit_id, server_price, allocations))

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

        total = sum(
            (qty * price
             for _, _, price, allocations in item_transit
             for _, qty in allocations),
            Decimal(0),
        )
        comment = _build_order_comment(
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
            delivery_address=body.delivery_address.strip(),
            comment=comment,
            manager_contact_snapshot=snapshot,
        )
        for item, _primary_transit_id, price_rub, allocations in item_transit:
            for part_transit_id, qty in allocations:
                self._repo.add_order_item(
                    order_id=order_id,
                    link_id=item.link_id,
                    quantity=qty,
                    price_rub=price_rub,
                    is_preorder=item.is_preorder,
                    transit_id=part_transit_id,
                )
        self._repo.append_status_history(
            order_id=order_id,
            status=status,
            old_status=None,
            comment=body.comment,
            changed_by=user.id,
            details_json=None,
        )
        sync_payload = self._repo.get_order_for_1c_sync(order_id)
        if not sync_payload:
            raise OrdersError(
                "INTERNAL_ERROR",
                "Order was created but sync payload could not be loaded",
                subcode="ORDER_SYNC_PAYLOAD_LOAD_FAILED",
            )
        try:
            # H3-8: только DB-часть (outbox INSERT) — в транзакции заказа.
            enqueue_result = enqueue_order_for_1c(self._db, sync_payload)
        except Order1cQueueError as exc:
            raise OrdersError(
                "INTERNAL_ERROR",
                "Failed to enqueue order for 1C exchange",
                subcode="ORDER_SYNC_ENQUEUE_FAILED",
            ) from exc
        # H0-2: ключ идемпотентности — в той же транзакции, что и заказ.
        # ON CONFLICT RETURNING: если None — параллельный запрос уже записал ключ.
        if idempotency_key:
            inserted = self._repo.try_store_idempotency(user.id, idempotency_key, order_id)
            if not inserted:
                self._db.rollback()
                existing_id = self._admin_repo.get_idempotent_order_id(user.id, idempotency_key)
                if existing_id:
                    existing_row = self._admin_repo.get_order(existing_id)
                    if existing_row:
                        return _row_to_order(existing_row)
                raise OrdersError(
                    "INTERNAL_ERROR",
                    "Idempotency conflict but existing order not found",
                    subcode="IDEMPOTENCY_CONFLICT",
                )
        self._db.commit()
        # H3-8: запись файла 1С — после commit. Сбой ФС не откатит заказ.
        enqueue_result.write_file()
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

    def list_orders(self, *, limit: int = 50, offset: int = 0) -> list[OrderOut]:
        return [_row_to_order(r) for r in self._repo.list_orders(limit=limit, offset=offset)]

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
        out.has_changes = len(out.changes) > 0
        out.items_snapshot = _sync_lines_from_history(history_rows)
        out.manager_comment = _manager_comment_from_history(history_rows)
        # Sync used to overwrite orders.comment with manager_comment — hide the duplicate.
        if (
            out.comment
            and out.manager_comment
            and out.comment.strip() == out.manager_comment.strip()
        ):
            out.comment = None
        elif out.comment and out.comment.strip() in {
            "Заказ помечен на удаление в 1С",
            "Отменен по согласию сторон",
        }:
            if not out.manager_comment:
                # Клиенту не показываем внутренние формулировки про учётную систему.
                raw_comment = out.comment.strip()
                out.manager_comment = (
                    "Заказ отменён"
                    if raw_comment == "Заказ помечен на удаление в 1С"
                    else raw_comment
                )
            out.comment = None
        if out.manager_comment and out.manager_comment.strip() == "Заказ помечен на удаление в 1С":
            out.manager_comment = "Заказ отменён"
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
            details_json=None,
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

    def apply_sync_response(
        self,
        body: OrderSyncResponseIn,
        *,
        changed_by: UUID | None,
    ) -> None:
        row = self._admin_repo.get_order(body.order_id)
        if not row:
            raise OrdersError(
                "NOT_FOUND",
                "Order not found",
                subcode="ORDER_NOT_FOUND",
            )
        from_status = str(row["status"])
        details = {
            "changes": [c.model_dump(mode="json", exclude_none=True) for c in body.changes],
            "items_snapshot": [
                i.model_dump(mode="json", exclude_none=True) for i in body.items
            ],
            # Decimal → str: history details идут через json.dumps в append_status_history
            "final_amount_rub": (
                str(body.final_amount_rub)
                if body.final_amount_rub is not None
                else None
            ),
            "error": body.error or None,
            "manager_comment": body.manager_comment,
        }
        self._admin_repo.apply_sync_response(
            body.order_id,
            status=body.status,
            external_id_1c=body.external_id_1c,
            external_number_1c=body.external_number_1c,
            final_amount_rub=body.final_amount_rub,
            manager_comment=body.manager_comment,
        )
        self._admin_repo.append_status_history(
            order_id=body.order_id,
            status=body.status,
            old_status=from_status,
            comment=body.manager_comment or body.error,
            changed_by=changed_by,
            details_json=details,
        )
        self._admin_db.commit()
        Sync1cHttpService(self._admin_db).complete_outgoing_order(
            order_id=body.order_id,
            request_id=body.request_id,
        )
        self._admin_db.commit()
