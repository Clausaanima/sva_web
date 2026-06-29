"""RLS isolation smoke (development-plan 2.3). Exit 0 if counts are 1/1/0."""
from __future__ import annotations

import os
import sys

import psycopg

def _api_url() -> str:
    base = os.environ.get(
        "DATABASE_URL",
        "postgresql://postgres:SvaPostgres_2026!@127.0.0.1:5433/sva",
    ).replace("postgresql+psycopg://", "postgresql://")
    if os.environ.get("RLS_TEST_AS_SUPERUSER") == "1":
        return base
    # sva_api has no BYPASSRLS — policies apply (unlike postgres superuser).
    return (
        os.environ.get("SVA_API_DATABASE_URL")
        or "postgresql://sva_api:SvaApi_Dev_2026!@127.0.0.1:5433/sva"
    )


def main() -> int:
    admin_url = os.environ.get(
        "DATABASE_URL",
        "postgresql://postgres:SvaPostgres_2026!@127.0.0.1:5433/sva",
    ).replace("postgresql+psycopg://", "postgresql://")

    with psycopg.connect(admin_url) as admin:
        with admin.transaction():
            with admin.cursor() as cur:
                _seed(cur)

    with psycopg.connect(_api_url()) as conn:
        with conn.transaction():
            with conn.cursor() as cur:
                _assert_counts(cur)

    print("RLS_OK")
    return 0


def _seed(cur) -> None:
    cur.execute(
        """
        INSERT INTO users (id, username, password_hash, full_name) VALUES
        ('11111111-1111-1111-1111-111111111101','user_a','hash','User A'),
        ('22222222-2222-2222-2222-222222222202','user_b','hash','User B')
        ON CONFLICT (id) DO NOTHING
        """
    )
    cur.execute(
        """
        INSERT INTO clients (id, external_id_1c, name, client_type) VALUES
        ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1','ext-a','Client A','ЮЛ'),
        ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2','ext-b','Client B','ЮЛ')
        ON CONFLICT (id) DO NOTHING
        """
    )
    cur.execute(
        """
        INSERT INTO user_client_links (user_id, client_id, is_default) VALUES
        ('11111111-1111-1111-1111-111111111101',
         'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', true),
        ('22222222-2222-2222-2222-222222222202',
         'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', true)
        ON CONFLICT DO NOTHING
        """
    )
    cur.execute(
        """
        INSERT INTO orders (id, user_id, client_id, status, order_type,
            total_amount_rub) VALUES
        ('99999999-9999-9999-9999-999999999901',
         '11111111-1111-1111-1111-111111111101',
         'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'draft', 'regular', 100),
        ('99999999-9999-9999-9999-999999999902',
         '22222222-2222-2222-2222-222222222202',
         'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'draft', 'regular', 200)
        ON CONFLICT (id) DO NOTHING
        """
    )


def _assert_counts(cur) -> None:
    cur.execute(
        "SET LOCAL app.current_user_id = '11111111-1111-1111-1111-111111111101'"
    )
    cur.execute("SELECT COUNT(*) FROM orders")
    user_a = cur.fetchone()[0]
    cur.execute(
        "SET LOCAL app.current_user_id = '22222222-2222-2222-2222-222222222202'"
    )
    cur.execute("SELECT COUNT(*) FROM orders")
    user_b = cur.fetchone()[0]
    cur.execute("RESET app.current_user_id")
    cur.execute("SELECT COUNT(*) FROM orders")
    anonymous = cur.fetchone()[0]

    print(f"user_a_orders={user_a} user_b_orders={user_b} anonymous_orders={anonymous}")
    if (user_a, user_b, anonymous) != (1, 1, 0):
        print("FAIL: expected 1, 1, 0", file=sys.stderr)
        raise SystemExit(1)


if __name__ == "__main__":
    sys.exit(main())
