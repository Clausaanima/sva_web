DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sva_api') THEN
        REVOKE SELECT, INSERT ON idempotency_keys FROM sva_api;
    END IF;
END $$;
