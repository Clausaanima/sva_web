"""catalog performance indexes (phase 11.11)

Revision ID: 20260610_0011
Revises: 20260604_0010
"""
from pathlib import Path
from typing import Sequence, Union

from alembic import op

revision: str = "20260610_0011"
down_revision: Union[str, None] = "20260604_0010"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_SQL = Path(__file__).resolve().parent / "sql"


def upgrade() -> None:
    op.execute((_SQL / "011_catalog_perf_indexes.up.sql").read_text(encoding="utf-8"))


def downgrade() -> None:
    op.execute((_SQL / "011_catalog_perf_indexes.down.sql").read_text(encoding="utf-8"))
