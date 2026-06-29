"""Issue B2B access code for a user (IT fallback when admin UI unavailable)."""
from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path

_BACKEND = Path(__file__).resolve().parents[1]
if str(_BACKEND) not in sys.path:
    sys.path.insert(0, str(_BACKEND))

from app.core.config import get_settings
from app.services.access_code_service import AccessCodeError, AccessCodeService


def _db_url() -> str:
    return get_settings().database_url.replace("postgresql+psycopg://", "postgresql://")


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate SVFA access code")
    parser.add_argument("--username", required=True)
    parser.add_argument(
        "--purpose",
        default="first_access",
        choices=("first_access", "password_reset", "access_code_reissue"),
    )
    args = parser.parse_args()

    from sqlalchemy import create_engine
    from sqlalchemy.orm import Session

    engine = create_engine(get_settings().database_url)
    with Session(engine) as session:
        from sqlalchemy import text

        row = session.execute(
            text("SELECT id FROM users WHERE username = :u"),
            {"u": args.username.strip().lower()},
        ).first()
        if not row:
            print(f"User not found: {args.username}", file=sys.stderr)
            sys.exit(1)
        user_id = row[0]
        try:
            code = AccessCodeService(session).issue_code(
                user_id, purpose=args.purpose, created_by=None
            )
            session.commit()
        except AccessCodeError as exc:
            print(f"Error: {exc.message} ({exc.subcode})", file=sys.stderr)
            sys.exit(2)

    site = get_settings().site_public_url.rstrip("/")
    print(f"Code: {code}")
    print(f"Welcome: {site}/welcome?code={code}")
    print(f"Login: {args.username.strip().lower()}")


if __name__ == "__main__":
    main()
