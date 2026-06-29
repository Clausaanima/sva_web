"""order express delivery type

Revision ID: 20260628_0013
Revises: 20260628_0012
"""
from pathlib import Path
from typing import Sequence, Union

from alembic import op

revision: str = "20260628_0013"
down_revision: Union[str, None] = "20260628_0012"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_SQL = Path(__file__).resolve().parent / "sql"


def upgrade() -> None:
    op.execute((_SQL / "013_order_delivery_type.up.sql").read_text(encoding="utf-8"))


def downgrade() -> None:
    op.execute((_SQL / "013_order_delivery_type.down.sql").read_text(encoding="utf-8"))
