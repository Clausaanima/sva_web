-- =============================================
-- БЛОК ЗАКАЗОВ 
-- =============================================

-- 1. Заказы (шапка документа)
CREATE TABLE IF NOT EXISTS orders (
    id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Синхронизация с 1С
    external_id_1c            TEXT UNIQUE,                    -- GUID документа ЗаказКлиента из 1С (заполняется при создании в 1С)
    external_number_1c        TEXT,                           -- Номер заказа в 1С (для отображения клиенту)
    
    -- Связи
    user_id                   UUID NOT NULL REFERENCES users(id),
    client_id                 UUID NOT NULL REFERENCES clients(id),        -- выбранный контрагент
    manager_id                UUID REFERENCES managers(id),               -- закреплённый менеджер на момент заказа
    
    -- Статус
    status                    TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN (
            'draft',                    -- черновик в приложении
            'sent_to_manager',          -- отправлен менеджеру
            'approved',                 -- согласован
            'rejected',                 -- отклонён
            'in_production',            -- в производстве / сборке
            'shipped',                  -- отгружен
            'completed',                -- выполнен
            'canceled'                  -- отменён
        )),
    
    -- Суммы (в RUB)
    total_amount_rub          NUMERIC(14,2) NOT NULL,         -- сумма по позициям без скидки
    discount_amount_rub       NUMERIC(14,2) DEFAULT 0,        -- сумма скидки (из клиента или ручная)
    final_amount_rub          NUMERIC(14,2) GENERATED ALWAYS AS 
        (total_amount_rub - discount_amount_rub) STORED,
    
    -- Доставка и доп.информация
    planned_shipment_date     DATE,                           -- планируемая дата отгрузки
    delivery_address          TEXT,
    delivery_recipient        TEXT,
    delivery_phone            TEXT,
    comment                   TEXT,
    
    -- Технические поля
    created_at                TIMESTAMPTZ DEFAULT NOW(),
    updated_at                TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Позиции заказа (табличная часть «Товары»)
CREATE TABLE IF NOT EXISTS order_items (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id            UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    
    -- Ссылка на конкретный вариант товара
    link_id             UUID NOT NULL REFERENCES product_characteristic_links(id),
    
    quantity            INTEGER NOT NULL CHECK (quantity > 0),
    price_rub           NUMERIC(12,2) NOT NULL,      -- цена на момент создания заказа (фиксируем!)
    total_rub           NUMERIC(14,2) GENERATED ALWAYS AS (quantity * price_rub) STORED,
    
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- 3. История изменений статуса (аудит + трекинг для клиента и менеджера)
CREATE TABLE IF NOT EXISTS order_status_history (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id       UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    status         TEXT NOT NULL,
    changed_by     UUID,                                 -- NULL = клиент через приложение, иначе менеджер
    comment        TEXT,
    created_at     TIMESTAMPTZ DEFAULT NOW()
);


-- =============================================
-- ЦВЕТЫ В ПУТИ (отдельная таблица)
-- =============================================

CREATE TABLE IF NOT EXISTS product_transit (
    id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    link_id                   UUID NOT NULL REFERENCES product_characteristic_links(id) ON DELETE CASCADE,
    
    -- Данные из 1С (Заказ поставщику)
    supplier_order_id_1c      TEXT,                              -- GUID заказа поставщику
    transit_quantity          INTEGER NOT NULL DEFAULT 0,        -- сколько стеблей/упаковок в пути
    expected_arrival_date     DATE NOT NULL,                     -- ожидаемая дата поступления
    
    supplier_name             TEXT,
    price_rub                 NUMERIC(12,2) NOT NULL,            -- цена по предзаказу (может отличаться от обычной)
    
    -- Ограничения для клиента
    is_available_for_preorder BOOLEAN DEFAULT true,
    max_preorder_quantity     INTEGER,                           -- максимум можно забронировать
    
    comment                   TEXT,                              -- доп.информация (например "прибудет в Москву 10 апреля")
    
    created_at                TIMESTAMPTZ DEFAULT NOW(),
    updated_at                TIMESTAMPTZ DEFAULT NOW()
);


-- Добавляем в таблицу orders
ALTER TABLE orders 
    ADD COLUMN IF NOT EXISTS order_type TEXT DEFAULT 'regular' 
        CHECK (order_type IN ('regular', 'preorder'));

-- Обновляем статусы (добавляем preorder)
ALTER TABLE orders 
    DROP CONSTRAINT IF EXISTS orders_status_check;

ALTER TABLE orders 
    ADD CONSTRAINT orders_status_check 
        CHECK (status IN (
            'draft', 'sent_to_manager', 'approved', 'rejected', 
            'in_production', 'shipped', 'completed', 'canceled',
            'preorder'                     -- новый статус для брони цветов в пути
        ));

-- Добавляем в order_items информацию, что это предзаказ
ALTER TABLE order_items 
    ADD COLUMN IF NOT EXISTS is_preorder BOOLEAN DEFAULT false,
    ADD COLUMN IF NOT EXISTS transit_id  UUID REFERENCES product_transit(id);   -- ссылка на конкретную поставку в пути

-- Индексы
CREATE INDEX IF NOT EXISTS idx_product_transit_link          ON product_transit(link_id);
CREATE INDEX IF NOT EXISTS idx_product_transit_arrival       ON product_transit(expected_arrival_date);
CREATE INDEX IF NOT EXISTS idx_product_transit_available     ON product_transit(is_available_for_preorder);
CREATE INDEX IF NOT EXISTS idx_product_transit_supplier_order ON product_transit(supplier_order_id_1c);


-- Материализованное представление специально для "Цветы в пути"
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_transit_flowers AS
SELECT 
    p.id                    AS product_id,
    p.name,
    p.category_id,
    p.color_name,
    p.country,
    p.vase_life_days,
    p.pack_quantity,
    p.pack_type,
    
    c.id                    AS characteristic_id,
    c.name                  AS characteristic_name,
    c.growth_cm,
    c.size,
    
    pcl.id                  AS variant_id,
    pt.id                   AS transit_id,
    pt.price_rub,
    pt.transit_quantity,
    pt.expected_arrival_date,
    pt.max_preorder_quantity,
    pt.supplier_name,
    pt.comment,
    
    (SELECT image_path 
     FROM product_images 
     WHERE product_id = p.id AND is_main = true 
     LIMIT 1)               AS main_image_path

FROM product_transit pt
JOIN product_characteristic_links pcl ON pcl.id = pt.link_id
JOIN products p ON p.id = pcl.product_id
JOIN characteristics c ON c.id = pcl.characteristic_id
WHERE pt.is_available_for_preorder = true 
  AND pt.expected_arrival_date >= CURRENT_DATE;


-- =============================================
-- ИНДЕКСЫ (критично для производительности)
-- =============================================
CREATE INDEX IF NOT EXISTS idx_orders_user_id      ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_client_id    ON orders(client_id);
CREATE INDEX IF NOT EXISTS idx_orders_status       ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at   ON orders(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_order_items_order   ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_link    ON order_items(link_id);

CREATE INDEX IF NOT EXISTS idx_order_status_history_order ON order_status_history(order_id);

-- =============================================
-- RLS (Row Level Security) — безопасность
-- =============================================
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_status_history ENABLE ROW LEVEL SECURITY;

-- Клиент видит только свои заказы (через свои контрагенты)
CREATE POLICY orders_select_policy ON orders
    USING (
        client_id IN (
            SELECT client_id 
            FROM user_client_links 
            WHERE user_id = current_setting('app.current_user_id', true)::UUID
        )
    );

-- Запрет редактирования чужих заказов
CREATE POLICY orders_insert_policy ON orders
    WITH CHECK (
        client_id IN (
            SELECT client_id 
            FROM user_client_links 
            WHERE user_id = current_setting('app.current_user_id', true)::UUID
        )
    );