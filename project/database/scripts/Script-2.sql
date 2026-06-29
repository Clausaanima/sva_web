-- =============================================
-- БЛОК НОМЕНКЛАТУРЫ
-- =============================================

-- 1. Категории (иерархия, как группы в 1С)
CREATE TABLE IF NOT EXISTS categories (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id_1c  TEXT UNIQUE,
    name            TEXT NOT NULL,
    parent_id       UUID REFERENCES categories(id) ON DELETE SET NULL,
    sort_order      INTEGER DEFAULT 0,
    is_active       BOOLEAN DEFAULT true,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id);

-- 2. Теги (для главной страницы, акций, подборок)
CREATE TABLE IF NOT EXISTS tags (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        TEXT NOT NULL UNIQUE,
    color       TEXT,                    -- hex для красивого отображения тега
    icon        TEXT,                    -- опционально
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Номенклатура (основная карточка)
CREATE TABLE IF NOT EXISTS products (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id_1c      TEXT UNIQUE NOT NULL,
    
    name                TEXT NOT NULL,
    category_id         UUID REFERENCES categories(id),
    group_path          TEXT,                           -- резервный путь группы из 1С
    
    color_name          TEXT,                           -- цвет на уровне номенклатуры
    country             TEXT,                           -- страна происхождения
    unit                TEXT NOT NULL DEFAULT 'шт',     -- единица измерения
    
    description         TEXT,
    vase_life_days      INTEGER,                        -- стойкость в вазе (дней)
    
    -- Быстрые флаги (относятся к номенклатуре)
    is_hit              BOOLEAN DEFAULT false,
    is_new              BOOLEAN DEFAULT false,
    is_seasonal         BOOLEAN DEFAULT false,
    
    -- Упаковка (относятся к номенклатуре)
    pack_quantity       INTEGER,                        -- сколько стеблей в стандартной упаковке
    pack_type           TEXT,                           -- "пачка", "коробка", "связка"
    min_order_quantity  INTEGER DEFAULT 1,
    min_order_unit      TEXT DEFAULT 'шт',
    
    is_active           BOOLEAN DEFAULT true,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Связка номенклатура ↔ теги
CREATE TABLE IF NOT EXISTS product_tags (
    product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    tag_id      UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (product_id, tag_id)
);

-- 5. Характеристики
CREATE TABLE IF NOT EXISTS characteristics (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id_1c      TEXT UNIQUE NOT NULL,
    name                TEXT NOT NULL,                  -- "60 см", "Крупный бутон" и т.д.
    growth_cm           INTEGER,                        -- рост
    size                TEXT,                           -- размер бутона
    type                TEXT,                           -- тип характеристики
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Связка Номенклатура + Характеристика (вариант товара)
CREATE TABLE IF NOT EXISTS product_characteristic_links (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id              UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    characteristic_id       UUID NOT NULL REFERENCES characteristics(id) ON DELETE CASCADE,
    external_link_id_1c     TEXT,
    is_active               BOOLEAN DEFAULT true,
    created_at              TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (product_id, characteristic_id)
);

-- 7. Актуальные цены
CREATE TABLE IF NOT EXISTS product_prices (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    link_id         UUID NOT NULL REFERENCES product_characteristic_links(id) ON DELETE CASCADE,
    price_rub       NUMERIC(12,2) NOT NULL,
    price_type      TEXT DEFAULT 'Оптовая',
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Актуальные остатки
CREATE TABLE IF NOT EXISTS product_stocks (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    link_id             UUID NOT NULL REFERENCES product_characteristic_links(id) ON DELETE CASCADE,
    stock_quantity      INTEGER NOT NULL DEFAULT 0,
    next_delivery_date  DATE,
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Фото (только к номенклатуре)
CREATE TABLE IF NOT EXISTS product_images (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id      UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    image_path      TEXT NOT NULL,
    is_main         BOOLEAN DEFAULT false,
    sort_order      INTEGER DEFAULT 0,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- ИНДЕКСЫ
-- =============================================
CREATE INDEX idx_products_category_id     ON products(category_id);
CREATE INDEX idx_products_color           ON products(color_name);
CREATE INDEX idx_products_country         ON products(country);
CREATE INDEX idx_products_is_hit          ON products(is_hit);
CREATE INDEX idx_products_is_new          ON products(is_new);
CREATE INDEX idx_products_pack_quantity   ON products(pack_quantity);

CREATE INDEX idx_characteristics_growth   ON characteristics(growth_cm);
CREATE INDEX idx_characteristics_size     ON characteristics(size);

CREATE INDEX idx_pcl_product              ON product_characteristic_links(product_id);
CREATE INDEX idx_pcl_characteristic       ON product_characteristic_links(characteristic_id);

CREATE INDEX idx_product_tags_product     ON product_tags(product_id);
CREATE INDEX idx_product_tags_tag         ON product_tags(tag_id);

-- =============================================
-- MATERIALIZED VIEW для каталога (быстрый грид и фильтры)
-- =============================================
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_catalog AS
SELECT 
    p.id                    AS product_id,
    p.name,
    p.color_name,
    p.country,
    p.unit,
    p.vase_life_days,
    p.is_hit,
    p.is_new,
    p.is_seasonal,
    p.pack_quantity,
    p.pack_type,
    p.min_order_quantity,
    
    cat.name                AS category_name,
    c.id                    AS characteristic_id,
    c.name                  AS characteristic_name,
    c.growth_cm,
    c.size,
    
    pcl.id                  AS variant_id,
    pr.price_rub,
    ps.stock_quantity,
    ps.next_delivery_date,
    
    (SELECT image_path 
     FROM product_images 
     WHERE product_id = p.id AND is_main = true 
     LIMIT 1)               AS main_image_path

FROM products p
JOIN product_characteristic_links pcl ON pcl.product_id = p.id
JOIN characteristics c ON c.id = pcl.characteristic_id
LEFT JOIN categories cat ON cat.id = p.category_id
LEFT JOIN product_prices pr ON pr.link_id = pcl.id
LEFT JOIN product_stocks ps ON ps.link_id = pcl.id
WHERE p.is_active = true AND pcl.is_active = true;

-- Индексы на MV
CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_catalog_variant ON mv_catalog(variant_id);
CREATE INDEX idx_mv_catalog_category    ON mv_catalog(category_name);
CREATE INDEX idx_mv_catalog_growth      ON mv_catalog(growth_cm);
CREATE INDEX idx_mv_catalog_price       ON mv_catalog(price_rub);
CREATE INDEX idx_mv_catalog_stock       ON mv_catalog(stock_quantity);
CREATE INDEX idx_mv_catalog_hit         ON mv_catalog(is_hit);

-- Функция для обновления MV после синхронизации
CREATE OR REPLACE FUNCTION refresh_catalog_mv()
RETURNS void AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_catalog;
END;
$$ LANGUAGE plpgsql;