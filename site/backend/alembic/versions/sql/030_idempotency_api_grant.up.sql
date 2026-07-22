-- H0-2: разрешить sva_api читать и писать idempotency_keys,
-- чтобы INSERT ключа шёл в той же транзакции, что и создание заказа.
-- На Managed PG без роли sva_api (только postgres-admin) — no-op.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sva_api') THEN
        GRANT SELECT, INSERT ON idempotency_keys TO sva_api;
    END IF;
END $$;
