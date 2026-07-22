#!/usr/bin/env python3
"""Validate 1C EPF transit (supplier orders) export JSON against SVA Web contract."""

from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import date
from pathlib import Path
from typing import Any

GUID_RE = re.compile(
    r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$"
)
REQUIRED_FIELDS = {
    "external_id_1c",
    "product_external_id_1c",
    "transit_quantity",
    "expected_arrival_date",
    "price_rub",
}


def _err(errors: list[str], path: str, message: str) -> None:
    errors.append(f"{path}: {message}")


def validate_package(data: Any) -> list[str]:
    errors: list[str] = []
    if not isinstance(data, dict):
        return ["root: expected JSON object"]

    sync_type = data.get("sync_type")
    if sync_type != "transit":
        _err(errors, "root.sync_type", "must be 'transit'")

    rows = data.get("product_transits")
    if rows is None:
        _err(errors, "root", "missing required array 'product_transits'")
        return errors
    if not isinstance(rows, list):
        _err(errors, "root.product_transits", "must be an array")
        return errors

    seen_ids: set[str] = set()
    for idx, item in enumerate(rows):
        path = f"product_transits[{idx}]"
        if not isinstance(item, dict):
            _err(errors, path, "expected object")
            continue
        missing = REQUIRED_FIELDS - item.keys()
        for field in sorted(missing):
            _err(errors, path, f"missing required field '{field}'")
        ext = item.get("external_id_1c")
        if ext is not None:
            ext_s = str(ext).strip()
            if not GUID_RE.match(ext_s):
                _err(errors, path, f"invalid UUID external_id_1c: {ext!r}")
            elif ext_s in seen_ids:
                _err(errors, path, f"duplicate external_id_1c: {ext_s}")
            else:
                seen_ids.add(ext_s)
        for guid_field in (
            "product_external_id_1c",
            "characteristic_external_id_1c",
            "supplier_order_id_1c",
            "category_external_id_1c",
        ):
            val = item.get(guid_field)
            if val is None:
                continue
            val_s = str(val).strip()
            if not val_s or val_s == "00000000-0000-0000-0000-000000000000":
                if guid_field == "characteristic_external_id_1c":
                    continue
            if val_s and not GUID_RE.match(val_s):
                _err(errors, path, f"invalid UUID {guid_field}: {val!r}")
        arrival = item.get("expected_arrival_date")
        if arrival is not None:
            try:
                date.fromisoformat(str(arrival).strip()[:10])
            except ValueError:
                _err(errors, path, f"invalid expected_arrival_date: {arrival!r}")
        qty = item.get("transit_quantity")
        if qty is not None:
            try:
                if int(qty) < 0:
                    _err(errors, path, "transit_quantity must be >= 0")
            except (TypeError, ValueError):
                _err(errors, path, "transit_quantity must be integer")
        price = item.get("price_rub")
        if price is not None:
            try:
                if float(price) < 0:
                    _err(errors, path, "price_rub must be >= 0")
            except (TypeError, ValueError):
                _err(errors, path, "price_rub must be number")
        growth = item.get("growth_cm")
        if growth is not None:
            try:
                if int(growth) < 0:
                    _err(errors, path, "growth_cm must be >= 0")
            except (TypeError, ValueError):
                _err(errors, path, "growth_cm must be integer")
        if item.get("category_external_id_1c") and not item.get("category_name"):
            _err(errors, path, "category_name required when category_external_id_1c is set")
        if item.get("category_name") and not item.get("category_external_id_1c"):
            _err(errors, path, "category_external_id_1c required when category_name is set")

    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", type=Path, help="Path to transit_sync JSON file")
    args = parser.parse_args()

    try:
        raw = args.path.read_bytes()
        data = json.loads(raw.decode("utf-8-sig"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1

    errors = validate_package(data)
    if errors:
        print(f"INVALID ({len(errors)} error(s)):", file=sys.stderr)
        for line in errors:
            print(f"  - {line}", file=sys.stderr)
        return 1

    rows = data.get("product_transits", [])
    print(f"OK: sync_type=transit, product_transits={len(rows)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
