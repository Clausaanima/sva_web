DROP INDEX IF EXISTS idx_products_color_name;
ALTER TABLE products DROP COLUMN IF EXISTS country;
ALTER TABLE products DROP COLUMN IF EXISTS color_name;
