ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS delivery_type TEXT NOT NULL DEFAULT 'standard'
    CHECK (delivery_type IN ('standard', 'express'));
