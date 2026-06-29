"""refresh_tokens for auth sessions

Revision ID: 20260515_0005
Revises: 20260515_0004
"""
from pathlib import Path
from typing import Sequence, Union

from alembic import op

revision: str = "20260515_0005"
down_revision: Union[str, None] = "20260515_0004"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_SQL = Path(__file__).resolve().parent / "sql"


def upgrade() -> None:
    op.execute((_SQL / "005_refresh_tokens.up.sql").read_text(encoding="utf-8"))


def downgrade() -> None:
    op.execute((_SQL / "005_refresh_tokens.down.sql").read_text(encoding="utf-8"))
