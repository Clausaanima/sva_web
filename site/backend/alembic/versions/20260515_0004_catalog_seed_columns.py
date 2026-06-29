"""catalog_seed_columns color_name country

Revision ID: 20260515_0004
Revises: 20260515_0003
Create Date: 2026-05-15
"""
from pathlib import Path
from typing import Sequence, Union

from alembic import op

revision: str = "20260515_0004"
down_revision: Union[str, None] = "20260515_0003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_SQL = Path(__file__).resolve().parent / "sql"


def upgrade() -> None:
    op.execute((_SQL / "004_catalog_seed_columns.up.sql").read_text(encoding="utf-8"))


def downgrade() -> None:
    op.execute((_SQL / "004_catalog_seed_columns.down.sql").read_text(encoding="utf-8"))
