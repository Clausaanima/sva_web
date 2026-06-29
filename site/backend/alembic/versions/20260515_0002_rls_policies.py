"""rls_policies v1

Revision ID: 20260515_0002
Revises: 20260515_0001
Create Date: 2026-05-15
"""
from pathlib import Path
from typing import Sequence, Union

from alembic import op

revision: str = "20260515_0002"
down_revision: Union[str, None] = "20260515_0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_SQL = Path(__file__).resolve().parent / "sql"


def upgrade() -> None:
    op.execute((_SQL / "002_rls_policies.up.sql").read_text(encoding="utf-8"))


def downgrade() -> None:
    op.execute((_SQL / "002_rls_policies.down.sql").read_text(encoding="utf-8"))
