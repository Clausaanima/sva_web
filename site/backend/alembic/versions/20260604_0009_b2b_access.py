"""B2B access codes, staff, admin audit

Revision ID: 20260604_0009
Revises: 20260520_0008
"""
from pathlib import Path
from typing import Sequence, Union

from alembic import op

revision: str = "20260604_0009"
down_revision: Union[str, None] = "20260520_0008"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_SQL = Path(__file__).resolve().parent / "sql"


def upgrade() -> None:
    op.execute((_SQL / "009_b2b_access.up.sql").read_text(encoding="utf-8"))


def downgrade() -> None:
    op.execute((_SQL / "009_b2b_access.down.sql").read_text(encoding="utf-8"))
