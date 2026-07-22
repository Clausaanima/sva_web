#!/usr/bin/env python3
"""Validate 1C EPF catalog export JSON (full/delta/ping) against contract v1."""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

GUID_RE = re.compile(
    r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$"
)
SYNC_TYPES = {"full", "delta", "ping"}
PRODUCT_FIELDS = {"external_id_1c", "name", "article", "updated_at_1c"}
OPTIONAL_PRODUCT_FIELDS = {"category_external_id_1c", "category_name"}
CHARACTERISTIC_FIELDS = {"external_id_1c", "product_external_id_1c", "name"}
PRICE_FIELDS = {"product_external_id_1c", "price_type", "price"}
STOCK_FIELDS = {"product_external_id_1c", "warehouse", "qty"}


def _err(errors: list[str], path: str, message: str) -> None:
    errors.append(f"{path}: {message}")


def _require_str(data: dict[str, Any], key: str, path: str, errors: list[str]) -> str | None:
    if key not in data:
        _err(errors, path, f"missing required field '{key}'")
        return None
    value = data[key]
    if not isinstance(value, str) or not value.strip():
        _err(errors, path, f"'{key}' must be a non-empty string")
        return None
    return value.strip()


def _require_number(data: dict[str, Any], key: str, path: str, errors: list[str]) -> float | None:
    if key not in data:
        _err(errors, path, f"missing required field '{key}'")
        return None
    value = data[key]
    if not isinstance(value, (int, float)):
        _err(errors, path, f"'{key}' must be a number")
        return None
    return float(value)


def validate_package(data: Any) -> list[str]:
    errors: list[str] = []
    if not isinstance(data, dict):
        return ["root: expected JSON object"]

    sync_type = _require_str(data, "sync_type", "root", errors)
    _require_str(data, "generated_at", "root", errors)

    for key in ("products", "product_prices", "product_stocks"):
        if key not in data:
            _err(errors, "root", f"missing required array '{key}'")
        elif not isinstance(data[key], list):
            _err(errors, f"root.{key}", "must be an array")

    if errors:
        return errors

    if sync_type not in SYNC_TYPES:
        _err(errors, "root.sync_type", f"must be one of {sorted(SYNC_TYPES)}")

    products = data["products"]
    prices = data["product_prices"]
    stocks = data["product_stocks"]
    characteristics = data.get("product_characteristics", [])
    if "product_characteristics" in data and not isinstance(characteristics, list):
        _err(errors, "root.product_characteristics", "must be an array")
        characteristics = []

    product_ids: set[str] = set()
    for idx, item in enumerate(products):
        path = f"products[{idx}]"
        if not isinstance(item, dict):
            _err(errors, path, "expected object")
            continue
        missing = PRODUCT_FIELDS - item.keys()
        if missing:
            _err(errors, path, f"missing fields: {sorted(missing)}")
            continue
        ext = _require_str(item, "external_id_1c", f"{path}.external_id_1c", errors)
        if ext and not GUID_RE.match(ext):
            _err(errors, path, "external_id_1c must be UUID")
        elif ext:
            product_ids.add(ext)
        cat_ext = item.get("category_external_id_1c")
        if cat_ext is not None:
            cat_ext = str(cat_ext).strip()
            if not GUID_RE.match(cat_ext):
                _err(errors, path, "category_external_id_1c must be UUID")
            elif not str(item.get("category_name", "")).strip():
                _err(errors, path, "category_name required when category_external_id_1c is set")
        category_ext = item.get("category_external_id_1c")
        if category_ext is not None:
            if not isinstance(category_ext, str) or not category_ext.strip():
                _err(errors, path, "category_external_id_1c must be a non-empty string")
            elif not GUID_RE.match(category_ext.strip()):
                _err(errors, path, "category_external_id_1c must be UUID")
        category_name = item.get("category_name")
        if category_name is not None and (
            not isinstance(category_name, str) or not category_name.strip()
        ):
            _err(errors, path, "category_name must be a non-empty string when present")

    for idx, item in enumerate(characteristics):
        path = f"product_characteristics[{idx}]"
        if not isinstance(item, dict):
            _err(errors, path, "expected object")
            continue
        missing = CHARACTERISTIC_FIELDS - item.keys()
        if missing:
            _err(errors, path, f"missing fields: {sorted(missing)}")
            continue
        ext = _require_str(item, "external_id_1c", path, errors)
        product_ext = _require_str(item, "product_external_id_1c", path, errors)
        _require_str(item, "name", path, errors)
        if ext and not GUID_RE.match(ext):
            _err(errors, path, "external_id_1c must be UUID")
        if product_ext and product_ids and product_ext not in product_ids:
            _err(errors, path, f"unknown product_external_id_1c '{product_ext}'")

    for idx, item in enumerate(prices):
        path = f"product_prices[{idx}]"
        if not isinstance(item, dict):
            _err(errors, path, "expected object")
            continue
        missing = PRICE_FIELDS - item.keys()
        if missing:
            _err(errors, path, f"missing fields: {sorted(missing)}")
            continue
        ext = _require_str(item, "product_external_id_1c", path, errors)
        _require_str(item, "price_type", path, errors)
        price = _require_number(item, "price", path, errors)
        if ext and product_ids and ext not in product_ids:
            _err(errors, path, f"unknown product_external_id_1c '{ext}'")
        if price is not None and price < 0:
            _err(errors, path, "price must be >= 0")

    for idx, item in enumerate(stocks):
        path = f"product_stocks[{idx}]"
        if not isinstance(item, dict):
            _err(errors, path, "expected object")
            continue
        missing = STOCK_FIELDS - item.keys()
        if missing:
            _err(errors, path, f"missing fields: {sorted(missing)}")
            continue
        ext = _require_str(item, "product_external_id_1c", path, errors)
        _require_str(item, "warehouse", path, errors)
        qty = _require_number(item, "qty", path, errors)
        if ext and product_ids and ext not in product_ids:
            _err(errors, path, f"unknown product_external_id_1c '{ext}'")

    if sync_type == "ping" and (products or prices or stocks):
        _err(errors, "root", "ping package should have empty arrays")

    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("files", nargs="+", type=Path, help="JSON file(s) from to_postgresql/")
    args = parser.parse_args()

    failed = 0
    for path in args.files:
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            print(f"FAIL {path}: {exc}")
            failed += 1
            continue

        errors = validate_package(data)
        if errors:
            print(f"FAIL {path}:")
            for line in errors:
                print(f"  - {line}")
            failed += 1
            continue

        sync_type = data.get("sync_type", "?")
        counts = (
            len(data.get("products", [])),
            len(data.get("product_characteristics", [])),
            len(data.get("product_prices", [])),
            len(data.get("product_stocks", [])),
        )
        print(
            f"OK   {path} sync_type={sync_type} "
            f"products/chars/prices/stocks={counts[0]}/{counts[1]}/{counts[2]}/{counts[3]}"
        )

    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
