"""home page banners (phase 13.9)

Revision ID: 20260628_0012
Revises: 20260610_0011
"""
from pathlib import Path
from typing import Sequence, Union

from alembic import op

revision: str = "20260628_0012"
down_revision: Union[str, None] = "20260610_0011"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_SQL = Path(__file__).resolve().parent / "sql"


def upgrade() -> None:
    op.execute((_SQL / "012_banners.up.sql").read_text(encoding="utf-8"))


def downgrade() -> None:
    op.execute((_SQL / "012_banners.down.sql").read_text(encoding="utf-8"))
