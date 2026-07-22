#!/usr/bin/env python3
"""Canonical order payload hash for EPF idempotency (phase 6.2).

Mirrors ObjectModule.bsl: ПостроитьКанонPayloadЗаказа + MD5.
"""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path
from typing import Any


def _str(value: Any) -> str:
    if value is None:
        return ""
    return str(value).strip()


def _num(value: Any) -> float:
    if value is None or value == "":
        return 0.0
    return float(value)


def _bool(value: Any) -> bool:
    if isinstance(value, bool):
        return value
    if value is None:
        return False
    return str(value).strip().lower() in {"1", "true", "yes", "да"}


def canonical_item(item: dict[str, Any]) -> dict[str, Any]:
    return {
        "link_id": _str(item.get("link_id")),
        "product_external_id_1c": _str(item.get("product_external_id_1c")),
        "quantity": _num(item.get("quantity")),
        "price_rub": _num(item.get("price_rub")),
        "is_preorder": _bool(item.get("is_preorder")),
    }


def canonical_payload(order: dict[str, Any]) -> dict[str, Any]:
    items = order.get("items") or order.get("order_items") or []
    if not isinstance(items, list):
        items = []
    canon_items = [canonical_item(i) for i in items if isinstance(i, dict)]
    canon_items.sort(
        key=lambda x: f"{x['link_id']}|{x['product_external_id_1c']}",
    )
    return {
        "id": _str(order.get("id")),
        "request_id": _str(order.get("request_id")),
        "status": _str(order.get("status")),
        "order_type": _str(order.get("order_type")),
        "client_id": _str(order.get("client_id")),
        "client_name": _str(order.get("client_name")),
        "client_inn": _str(order.get("client_inn")),
        "delivery_date": _str(order.get("delivery_date")),
        "delivery_type": _str(order.get("delivery_type")),
        "delivery_slot": _str(order.get("delivery_slot")),
        "comment": _str(order.get("comment")),
        "delivery_address": _str(order.get("delivery_address")),
        "items": canon_items,
    }


def payload_hash(order: dict[str, Any]) -> str:
    canon = canonical_payload(order)
    raw = json.dumps(canon, ensure_ascii=False, separators=(",", ":"), sort_keys=True)
    return hashlib.md5(raw.encode("utf-8")).hexdigest()


def idempotency_key(order: dict[str, Any]) -> str:
    order_id = _str(order.get("id"))
    request_id = _str(order.get("request_id")) or "-"
    return f"{order_id}|{request_id}|{payload_hash(order)}"


def main() -> int:
    if len(sys.argv) < 2:
        print("Usage: validate-1c-order-idempotency.py <order.json>", file=sys.stderr)
        return 2
    path = Path(sys.argv[1])
    order = json.loads(path.read_text(encoding="utf-8"))
    print("payload_hash:", payload_hash(order))
    print("idempotency_key:", idempotency_key(order))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
