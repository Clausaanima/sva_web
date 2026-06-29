"""Apply dev catalog seed (development-plan 2.4)."""
from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "site" / "backend" / "scripts"))

from seed_dev_data import main  # noqa: E402

if __name__ == "__main__":
    main()
