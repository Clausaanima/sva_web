-- =============================================
-- ДОПОЛНИТЕЛЬНЫЕ ТАБЛИЦЫ 
-- =============================================

-- 1. Корзина (Cart) — временное хранилище до отправки заказа
CREATE TABLE IF NOT EXISTS carts (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id           UUID NOT NULL REFERENCES clients(id),   -- от какого контрагента собирает
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, client_id)
);

CREATE TABLE IF NOT EXISTS cart_items (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cart_id             UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
    link_id             UUID NOT NULL REFERENCES product_characteristic_links(id),
    quantity            INTEGER NOT NULL CHECK (quantity > 0),
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Баннеры главной страницы и акций
CREATE TABLE IF NOT EXISTS banners (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           TEXT,
    subtitle        TEXT,
    image_path      TEXT NOT NULL,
    link_type       TEXT,                    -- catalog / promotions / order etc.
    link_value      TEXT,
    is_active       BOOLEAN DEFAULT true,
    sort_order      INTEGER DEFAULT 0,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Акции / Подборки (для главной страницы)
CREATE TABLE IF NOT EXISTS promotions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           TEXT NOT NULL,
    description     TEXT,
    image_path      TEXT,
    start_date      DATE,
    end_date        DATE,
    is_active       BOOLEAN DEFAULT true,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Связка акций с товарами (если нужно)
CREATE TABLE IF NOT EXISTS promotion_products (
    promotion_id    UUID NOT NULL REFERENCES promotions(id) ON DELETE CASCADE,
    product_id      UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    PRIMARY KEY (promotion_id, product_id)
);

-- 4. FAQ
CREATE TABLE IF NOT EXISTS faq (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question        TEXT NOT NULL,
    answer          TEXT NOT NULL,
    sort_order      INTEGER DEFAULT 0,
    is_active       BOOLEAN DEFAULT true,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 5. История заказов клиента уже покрыта через orders + order_status_history
-- 6. Анкета / Опрос первого входа (для новых клиентов)
CREATE TABLE IF NOT EXISTS client_surveys (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id           UUID REFERENCES clients(id),
    answers             JSONB NOT NULL,                    -- гибко храним все ответы
    completed_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Логи синхронизации из 1С (важно для отладки)
CREATE TABLE IF NOT EXISTS sync_logs (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sync_type           TEXT NOT NULL,                    -- products / clients / orders / stocks
    started_at          TIMESTAMPTZ DEFAULT NOW(),
    finished_at         TIMESTAMPTZ,
    records_processed   INTEGER,
    status              TEXT NOT NULL,                    -- success / error / partial
    error_message       TEXT,
    created_at          TIMESTAMPTZ DEFAULT NOW()
);



