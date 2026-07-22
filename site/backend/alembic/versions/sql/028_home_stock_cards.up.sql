CREATE TABLE IF NOT EXISTS home_stock_cards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    price_label TEXT,
    image_url TEXT NOT NULL,
    link_url TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_home_stock_cards_active_sort
    ON home_stock_cards (is_active, sort_order);

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sva_app') THEN
        GRANT SELECT ON home_stock_cards TO sva_app;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sva_api') THEN
        GRANT SELECT ON home_stock_cards TO sva_api;
    END IF;
END $$;

INSERT INTO home_stock_cards (id, title, price_label, image_url, link_url, sort_order, is_active)
VALUES
    (
        'a1000001-0001-4000-8000-000000000001',
        'Пионы «Сара»',
        'от 3 900 ₽',
        '/home/warehouse/hydrangea-trolley.jpg',
        '/catalog?q=%D0%BF%D0%B8%D0%BE%D0%BD',
        0,
        true
    ),
    (
        'a1000001-0001-4000-8000-000000000002',
        'Розы садовые',
        'от 2 800 ₽',
        '/home/warehouse/rose-shelves.jpg',
        '/catalog?q=%D1%80%D0%BE%D0%B7',
        1,
        true
    ),
    (
        'a1000001-0001-4000-8000-000000000003',
        'Георгины',
        'от 2 400 ₽',
        '/home/warehouse/amaryllis-grid.jpg',
        '/catalog?q=%D0%B3%D0%B5%D0%BE%D1%80%D0%B3',
        2,
        true
    ),
    (
        'a1000001-0001-4000-8000-000000000004',
        'Монобукет недели',
        '3 200 ₽',
        '/home/warehouse/rose-trolley.jpg',
        '/catalog',
        3,
        true
    )
ON CONFLICT (id) DO NOTHING;
