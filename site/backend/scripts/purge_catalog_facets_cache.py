#!/usr/bin/env python3
"""Сброс Redis-кэша фасетов каталога после sync из 1С / импорта XLSX."""
from __future__ import annotations

import sys
from pathlib import Path

_BACKEND = Path(__file__).resolve().parents[1]
if str(_BACKEND) not in sys.path:
    sys.path.insert(0, str(_BACKEND))

from app.cache.redis import purge_keys  # noqa: E402


def main() -> None:
    deleted = purge_keys("catalog:facets:*")
    print(f"Purged catalog facets cache keys: {deleted}")


if __name__ == "__main__":
    main()
