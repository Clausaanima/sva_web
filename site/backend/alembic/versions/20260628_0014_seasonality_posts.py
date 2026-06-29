"""seasonality posts (CMS)

Revision ID: 20260628_0014
Revises: 20260628_0013
"""
from pathlib import Path
from typing import Sequence, Union

from alembic import op

revision: str = "20260628_0014"
down_revision: Union[str, None] = "20260628_0013"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_SQL = Path(__file__).resolve().parent / "sql"


def upgrade() -> None:
    op.execute((_SQL / "014_seasonality_posts.up.sql").read_text(encoding="utf-8"))


def downgrade() -> None:
    op.execute((_SQL / "014_seasonality_posts.down.sql").read_text(encoding="utf-8"))
