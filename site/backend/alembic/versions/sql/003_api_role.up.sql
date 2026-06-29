-- Application login without BYPASSRLS (RLS enforced in API sessions)

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sva_api') THEN
        CREATE ROLE sva_api LOGIN PASSWORD 'SvaApi_Dev_2026!' IN ROLE sva_app;
    END IF;
END
$$;

GRANT CONNECT ON DATABASE sva TO sva_api;
GRANT USAGE ON SCHEMA public TO sva_api;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO sva_api;

COMMENT ON ROLE sva_api IS
    'Dev API login; RLS enforced. Change password outside local dev. Sync uses separate BYPASSRLS role.';
