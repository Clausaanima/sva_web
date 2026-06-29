"""User session_version for immediate logout

Revision ID: 20260604_0010
Revises: 20260604_0009
"""
from pathlib import Path
from typing import Sequence, Union

from alembic import op

revision: str = "20260604_0010"
down_revision: Union[str, None] = "20260604_0009"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_SQL = Path(__file__).resolve().parent / "sql"


def upgrade() -> None:
    op.execute((_SQL / "010_session_version.up.sql").read_text(encoding="utf-8"))


def downgrade() -> None:
    op.execute((_SQL / "010_session_version.down.sql").read_text(encoding="utf-8"))
