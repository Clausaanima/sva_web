-- =============================================
-- БЛОК: КЛИЕНТЫ, ПОЛЬЗОВАТЕЛИ И МЕНЕДЖЕРЫ
-- PostgreSQL 16+
-- =============================================

-- 1. Пользователи приложения (тот, кто логинится)
CREATE TABLE IF NOT EXISTS users (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username            TEXT UNIQUE NOT NULL,
    password_hash       TEXT NOT NULL,
    full_name           TEXT,                          -- ФИО контактного лица
    phone               TEXT,
    email               TEXT UNIQUE,
    is_approved         BOOLEAN DEFAULT false,         -- пока false — нельзя отправлять заказы
    last_login          TIMESTAMPTZ,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Контрагенты из 1С:УНФ
CREATE TABLE IF NOT EXISTS clients (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id_1c        TEXT UNIQUE NOT NULL,           -- GUID контрагента из 1С
    name                  TEXT NOT NULL,
    full_name             TEXT,
    client_type           TEXT NOT NULL 
        CHECK (client_type IN ('ЮЛ', 'ИП', 'ФЛ', 'ГО')),
    inn                   TEXT,
    kpp                   TEXT,
    legal_address         TEXT,
    actual_address        TEXT,
    phone                 TEXT,
    email                 TEXT,
    is_active             BOOLEAN DEFAULT true,
    created_at            TIMESTAMPTZ DEFAULT NOW(),
    updated_at            TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Связка: Пользователь ↔ Контрагент (главная таблица для множественной принадлежности)
CREATE TABLE IF NOT EXISTS user_client_links (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id         UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    is_default        BOOLEAN DEFAULT false,               -- дефолтный контрагент для оформления заказа
    role_in_client    TEXT DEFAULT 'manager',
    granted_at        TIMESTAMPTZ DEFAULT NOW(),
    granted_by        UUID,                                -- UUID менеджера, который дал доступ
    UNIQUE (user_id, client_id)
);

-- 4. Менеджеры (ответственные из 1С:УНФ)
CREATE TABLE IF NOT EXISTS managers (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id_1c      TEXT UNIQUE,                       -- ID сотрудника из 1С
    full_name           TEXT NOT NULL,
    phone               TEXT,
    email               TEXT,
    social_link         TEXT,                              -- Telegram / WhatsApp и т.д.
    is_active           BOOLEAN DEFAULT true,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Связка: Пользователь ↔ Менеджер (закреплённый менеджер)
CREATE TABLE IF NOT EXISTS user_manager_links (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    manager_id        UUID NOT NULL REFERENCES managers(id),
    is_default        BOOLEAN DEFAULT false,
    assigned_at       TIMESTAMPTZ DEFAULT NOW(),
    assigned_by       UUID,
    UNIQUE (user_id, manager_id)
);

-- 6. Скидки (отдельная таблица)
CREATE TABLE IF NOT EXISTS discounts (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name                TEXT NOT NULL,
    discount_percent    NUMERIC(5,2) NOT NULL CHECK (discount_percent >= 0 AND discount_percent <= 100),
    description         TEXT,
    is_active           BOOLEAN DEFAULT true,
    valid_from          DATE,
    valid_to            DATE,
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Связка: Контрагент ↔ Скидка (many-to-many)
CREATE TABLE IF NOT EXISTS client_discounts (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id         UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    discount_id       UUID NOT NULL REFERENCES discounts(id) ON DELETE CASCADE,
    applied_at        TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (client_id, discount_id)
);

-- =============================================
-- ИНДЕКСЫ для производительности
-- =============================================
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_clients_external_id ON clients(external_id_1c);
CREATE INDEX IF NOT EXISTS idx_managers_external_id ON managers(external_id_1c);
CREATE INDEX IF NOT EXISTS idx_user_client_links_user ON user_client_links(user_id);
CREATE INDEX IF NOT EXISTS idx_user_client_links_client ON user_client_links(client_id);
CREATE INDEX IF NOT EXISTS idx_user_manager_links_user ON user_manager_links(user_id);

-- =============================================
-- RLS (Row Level Security) — базовые политики
-- =============================================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_client_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_manager_links ENABLE ROW LEVEL SECURITY;

-- Пример политики (можно расширить позже):
-- Пользователь видит только свои связи
CREATE POLICY user_client_links_select_policy ON user_client_links
    USING (user_id = current_setting('app.current_user_id', true)::UUID);

-- =============================================
-- ТРИГГЕРЫ для updated_at
-- =============================================
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trig_users_update BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER trig_clients_update BEFORE UPDATE ON clients
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER trig_managers_update BEFORE UPDATE ON managers
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();


