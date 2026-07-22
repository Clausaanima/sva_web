"""Helpers for tests against imported catalog data."""
from __future__ import annotations

from fastapi.testclient import TestClient


def catalog_items(
    client: TestClient,
    *,
    headers: dict,
    scope: str = "in_stock",
    limit: int = 1,
    offset: int = 0,
) -> list[dict]:
    r = client.get(
        "/api/v1/catalog",
        params={"scope": scope, "limit": limit, "offset": offset},
        headers=headers,
    )
    assert r.status_code == 200, r.text
    body = r.json()
    return body["items"] if isinstance(body, dict) else body


def first_in_stock_line(client: TestClient, headers: dict) -> dict:
    items = catalog_items(client, headers=headers, scope="in_stock", limit=1)
    assert items, "No in_stock catalog items — run seed/import"
    return items[0]


def first_transit_line(client: TestClient, headers: dict) -> dict:
    items = catalog_items(client, headers=headers, scope="transit", limit=1)
    assert items, "No transit catalog items — run seed/import"
    return items[0]


def pack_order_quantity(line: dict, packs: int = 1) -> int:
    """Количество стеблей, кратное упаковке (как в UI корзины)."""
    pack = int(line.get("pack_quantity") or 25)
    return max(1, pack) * packs
