"""product_images for catalog photos

Revision ID: 20260520_0008
Revises: 20260520_0007
"""
from pathlib import Path
from typing import Sequence, Union

from alembic import op

revision: str = "20260520_0008"
down_revision: Union[str, None] = "20260520_0007"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_SQL = Path(__file__).resolve().parent / "sql"


def upgrade() -> None:
    op.execute((_SQL / "008_product_images.up.sql").read_text(encoding="utf-8"))


def downgrade() -> None:
    op.execute((_SQL / "008_product_images.down.sql").read_text(encoding="utf-8"))
