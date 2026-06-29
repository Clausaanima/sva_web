-- Manual RLS isolation test (migrations 0002 + 0003).
-- Seed as postgres, then connect as sva_api (postgres BYPASSRLS ignores policies):
--   psql ... -U postgres -d sva -f test_rls_isolation.sql   -- inserts only if run whole file as postgres
-- Prefer: python project/database/scripts/run_rls_test.py

BEGIN;

-- Fixture: two users, two clients, one order each
INSERT INTO users (id, username, password_hash, full_name)
VALUES
    ('11111111-1111-1111-1111-111111111101', 'user_a', 'hash', 'User A'),
    ('22222222-2222-2222-2222-222222222202', 'user_b', 'hash', 'User B')
ON CONFLICT (id) DO NOTHING;

INSERT INTO clients (id, external_id_1c, name, client_type)
VALUES
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'ext-client-a', 'Client A', 'ЮЛ'),
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'ext-client-b', 'Client B', 'ЮЛ')
ON CONFLICT (id) DO NOTHING;

INSERT INTO user_client_links (user_id, client_id, is_default)
VALUES
    ('11111111-1111-1111-1111-111111111101', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', true),
    ('22222222-2222-2222-2222-222222222202', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', true)
ON CONFLICT DO NOTHING;

INSERT INTO orders (id, user_id, client_id, status, order_type, total_amount_rub)
VALUES
    ('99999999-9999-9999-9999-999999999901', '11111111-1111-1111-1111-111111111101', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'draft', 'regular', 100),
    ('99999999-9999-9999-9999-999999999902', '22222222-2222-2222-2222-222222222202', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'draft', 'regular', 200)
ON CONFLICT (id) DO NOTHING;

-- Checks below must run as sva_api (see run_rls_test.py). Superuser sees all rows.

-- As user A: must see 1 order
SET LOCAL app.current_user_id = '11111111-1111-1111-1111-111111111101';
SELECT COUNT(*) AS orders_visible_user_a FROM orders;

-- As user B: must see 1 order (different)
SET LOCAL app.current_user_id = '22222222-2222-2222-2222-222222222202';
SELECT COUNT(*) AS orders_visible_user_b FROM orders;

-- No session user: must see 0
RESET app.current_user_id;
SELECT COUNT(*) AS orders_visible_anonymous FROM orders;

ROLLBACK;
