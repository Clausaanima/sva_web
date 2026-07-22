#!/usr/bin/env python3
"""Compare expected flowers from 1C xls export vs prod in_stock catalog."""
from __future__ import annotations

import json
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

import xlrd

API = "https://svabot.ru/api/v1/catalog"


def load_rows(path: Path) -> list[dict]:
    wb = xlrd.open_workbook(str(path))
    sh = wb.sheet_by_index(0)
    rows: list[dict] = []
    for r in range(1, sh.nrows):
        raw = str(sh.cell_value(r, 1)).strip()
        char = str(sh.cell_value(r, 2)).strip() if sh.ncols > 2 else ""
        qty_cell = sh.cell_value(r, 3) if sh.ncols > 3 else 0
        qty = int(float(qty_cell)) if qty_cell else 0
        match = re.search(r"[A-Za-z].*$", raw)
        search = match.group(0).strip() if match else raw
        rows.append({"row": r, "raw": raw, "search": search, "char": char, "qty_xls": qty})
    return rows


def catalog_search(q: str, limit: int = 20) -> list[dict]:
    url = f"{API}?scope=in_stock&q={urllib.parse.quote(q)}&limit={limit}"
    with urllib.request.urlopen(url, timeout=30) as resp:
        data = json.loads(resp.read().decode())
    return data.get("items", [])


def main() -> int:
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(r"c:\Users\User\Downloads\ааа.xls")
    rows = load_rows(path)
    missing: list[dict] = []
    found: list[dict] = []
    weak: list[dict] = []

    for item in rows:
        items = catalog_search(item["search"])
        match = None
        for it in items:
            sizes = it.get("available_sizes") or []
            name = it.get("name", "")
            if item["char"] and (item["char"] in sizes or item["char"] in name):
                match = it
                break
        if not match and items:
            match = items[0]
        if not match:
            missing.append(item)
            continue
        row = {
            **item,
            "name": match["name"],
            "stock": int(match.get("stock_quantity") or 0),
            "id": match["id"],
        }
        found.append(row)
        if row["stock"] <= 0:
            weak.append(row)

    print(f"TOTAL {len(rows)} | FOUND {len(found)} | MISSING {len(missing)} | ZERO_STOCK {len(weak)}")
    if missing:
        print("\n=== NOT IN CATALOG (in_stock) ===")
        for m in missing:
            print(f"  {m['search']} / {m['char']}  qty_xls={m['qty_xls']}")
    if weak:
        print("\n=== IN CATALOG BUT stock=0 ===")
        for w in weak:
            print(f"  {w['name']} / {w['char']}  site={w['stock']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
