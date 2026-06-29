-- RLS policies v1 (scope via user_client_links + app.current_user_id)

CREATE OR REPLACE FUNCTION app_current_user_id()
RETURNS uuid
LANGUAGE sql
STABLE
AS $$
    SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid;
$$;

COMMENT ON FUNCTION app_current_user_id() IS
    'Session user id set by API: SET LOCAL app.current_user_id = <uuid>';

-- Roles (backend uses postgres owner in dev; production: dedicated login without BYPASSRLS)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sva_app') THEN
        CREATE ROLE sva_app NOLOGIN;
    END IF;
END
$$;

-- Sensitive tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_client_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_status_history ENABLE ROW LEVEL SECURITY;

ALTER TABLE users FORCE ROW LEVEL SECURITY;
ALTER TABLE clients FORCE ROW LEVEL SECURITY;
ALTER TABLE user_client_links FORCE ROW LEVEL SECURITY;
ALTER TABLE orders FORCE ROW LEVEL SECURITY;
ALTER TABLE order_items FORCE ROW LEVEL SECURITY;
ALTER TABLE order_status_history FORCE ROW LEVEL SECURITY;

-- users: own profile only
CREATE POLICY users_self_select ON users
    FOR SELECT
    USING (id = app_current_user_id());

CREATE POLICY users_self_update ON users
    FOR UPDATE
    USING (id = app_current_user_id())
    WITH CHECK (id = app_current_user_id());

-- user_client_links: own links
CREATE POLICY user_client_links_own ON user_client_links
    FOR ALL
    USING (user_id = app_current_user_id())
    WITH CHECK (user_id = app_current_user_id());

-- clients: linked contragents
CREATE POLICY clients_linked_select ON clients
    FOR SELECT
    USING (
        id IN (
            SELECT ucl.client_id
            FROM user_client_links ucl
            WHERE ucl.user_id = app_current_user_id()
        )
    );

-- orders (from Script-3)
CREATE POLICY orders_select_policy ON orders
    FOR SELECT
    USING (
        client_id IN (
            SELECT ucl.client_id
            FROM user_client_links ucl
            WHERE ucl.user_id = app_current_user_id()
        )
    );

CREATE POLICY orders_insert_policy ON orders
    FOR INSERT
    WITH CHECK (
        user_id = app_current_user_id()
        AND client_id IN (
            SELECT ucl.client_id
            FROM user_client_links ucl
            WHERE ucl.user_id = app_current_user_id()
        )
    );

CREATE POLICY orders_update_policy ON orders
    FOR UPDATE
    USING (
        client_id IN (
            SELECT ucl.client_id
            FROM user_client_links ucl
            WHERE ucl.user_id = app_current_user_id()
        )
    )
    WITH CHECK (
        client_id IN (
            SELECT ucl.client_id
            FROM user_client_links ucl
            WHERE ucl.user_id = app_current_user_id()
        )
    );

-- order_items: via parent order scope
CREATE POLICY order_items_scope ON order_items
    FOR ALL
    USING (
        order_id IN (
            SELECT o.id
            FROM orders o
            WHERE o.client_id IN (
                SELECT ucl.client_id
                FROM user_client_links ucl
                WHERE ucl.user_id = app_current_user_id()
            )
        )
    )
    WITH CHECK (
        order_id IN (
            SELECT o.id
            FROM orders o
            WHERE o.client_id IN (
                SELECT ucl.client_id
                FROM user_client_links ucl
                WHERE ucl.user_id = app_current_user_id()
            )
        )
    );

-- order_status_history: via order
CREATE POLICY order_status_history_scope ON order_status_history
    FOR ALL
    USING (
        order_id IN (
            SELECT o.id
            FROM orders o
            WHERE o.client_id IN (
                SELECT ucl.client_id
                FROM user_client_links ucl
                WHERE ucl.user_id = app_current_user_id()
            )
        )
    )
    WITH CHECK (
        order_id IN (
            SELECT o.id
            FROM orders o
            WHERE o.client_id IN (
                SELECT ucl.client_id
                FROM user_client_links ucl
                WHERE ucl.user_id = app_current_user_id()
            )
        )
    );

GRANT USAGE ON SCHEMA public TO sva_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO sva_app;
