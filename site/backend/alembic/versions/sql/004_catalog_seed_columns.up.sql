-- Catalog filter fields (Script-2 / page §2.2.1); dev seed in run_seed.py

ALTER TABLE products ADD COLUMN IF NOT EXISTS color_name TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS country TEXT;

CREATE INDEX IF NOT EXISTS idx_products_color_name ON products(color_name);
