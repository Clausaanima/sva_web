#!/usr/bin/env python3
"""Validate 1C EPF clients (counterparties) export JSON against SVA Web contract."""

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
CLIENT_TYPES = {"ЮЛ", "ИП", "ФЛ", "ГО"}
CLIENT_TYPE_ALIASES = {
    "ЮЛ": "ЮЛ",
    "ЮР": "ЮЛ",
    "ЮРЛИЦО": "ЮЛ",
    "LEGAL": "ЮЛ",
    "ИП": "ИП",
    "ФЛ": "ФЛ",
    "ФИЗ": "ФЛ",
    "ФИЗЛИЦО": "ФЛ",
    "ГО": "ГО",
}
REQUIRED_FIELDS = {"external_id_1c", "name", "client_type"}


def _err(errors: list[str], path: str, message: str) -> None:
    errors.append(f"{path}: {message}")


def _normalize_client_type(raw: object) -> str | None:
    if raw is None:
        return None
    key = str(raw).strip().upper().replace(" ", "").replace(".", "")
    if key in CLIENT_TYPES:
        return key
    return CLIENT_TYPE_ALIASES.get(key)


def validate_package(data: Any) -> list[str]:
    errors: list[str] = []
    if not isinstance(data, dict):
        return ["root: expected JSON object"]

    sync_type = data.get("sync_type")
    if sync_type != "clients":
        _err(errors, "root.sync_type", "must be 'clients'")

    clients = data.get("clients")
    if clients is None:
        _err(errors, "root", "missing required array 'clients'")
        return errors
    if not isinstance(clients, list):
        _err(errors, "root.clients", "must be an array")
        return errors

    seen_ids: set[str] = set()
    for idx, item in enumerate(clients):
        path = f"clients[{idx}]"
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
        name = item.get("name")
        if name is not None and (not isinstance(name, str) or not str(name).strip()):
            _err(errors, path, "'name' must be a non-empty string")
        client_type = _normalize_client_type(item.get("client_type"))
        if item.get("client_type") is not None and not client_type:
            _err(errors, path, f"invalid client_type: {item.get('client_type')!r}")
        is_active = item.get("is_active", True)
        if is_active is not None and not isinstance(is_active, bool):
            if str(is_active).strip().lower() not in ("1", "true", "yes", "да", "0", "false", "no", "нет"):
                _err(errors, path, "'is_active' must be boolean")

    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", type=Path, help="Path to clients_sync JSON file")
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

    clients = data.get("clients", [])
    print(f"OK: sync_type=clients, clients={len(clients)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
