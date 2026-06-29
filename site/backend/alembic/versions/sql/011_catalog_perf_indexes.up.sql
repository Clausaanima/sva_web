-- Phase 11.11: catalog hot-path indexes (ADR-010)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_products_name_trgm
    ON products USING gin (name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_product_stocks_link_updated
    ON product_stocks (link_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_product_prices_link_updated
    ON product_prices (link_id, updated_at DESC);
