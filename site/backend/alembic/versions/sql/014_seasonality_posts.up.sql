CREATE TABLE IF NOT EXISTS seasonality_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    excerpt TEXT,
    body TEXT,
    image_url TEXT NOT NULL,
    flower_links JSONB NOT NULL DEFAULT '[]'::jsonb,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    valid_from TIMESTAMPTZ,
    valid_to TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_seasonality_posts_active_sort
    ON seasonality_posts (is_active, sort_order);

GRANT SELECT ON seasonality_posts TO sva_app;
GRANT SELECT ON seasonality_posts TO sva_api;
