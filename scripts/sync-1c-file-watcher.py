#!/usr/bin/env python3
"""Repo-root launcher for the 1C file queue watcher."""

from __future__ import annotations

import runpy
from pathlib import Path

_TARGET = Path(__file__).resolve().parent.parent / "site" / "backend" / "scripts" / "run_sync_1c_file_watcher.py"

if __name__ == "__main__":
    runpy.run_path(str(_TARGET), run_name="__main__")
