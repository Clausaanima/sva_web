-- SVA Web R1 initial schema (canon: DBML + SCHEMA_RECONCILIATION)

CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT,
    phone TEXT,
    email TEXT UNIQUE,
    is_approved BOOLEAN DEFAULT false,
    last_login TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id_1c TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    full_name TEXT,
    client_type TEXT NOT NULL CHECK (client_type IN ('ЮЛ', 'ИП', 'ФЛ', 'ГО')),
    inn TEXT,
    kpp TEXT,
    legal_address TEXT,
    actual_address TEXT,
    phone TEXT,
    email TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE managers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id_1c TEXT UNIQUE,
    full_name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    social_link TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE user_client_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    is_default BOOLEAN DEFAULT false,
    role_in_client TEXT DEFAULT 'manager',
    granted_at TIMESTAMPTZ DEFAULT NOW(),
    granted_by UUID,
    UNIQUE (user_id, client_id)
);

CREATE TABLE user_manager_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    manager_id UUID NOT NULL REFERENCES managers(id),
    is_default BOOLEAN DEFAULT false,
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    assigned_by UUID,
    UNIQUE (user_id, manager_id)
);

CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id_1c TEXT UNIQUE,
    name TEXT NOT NULL,
    parent_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id_1c TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    category_id UUID REFERENCES categories(id),
    description TEXT,
    is_hit BOOLEAN DEFAULT false,
    is_new BOOLEAN DEFAULT false,
    is_seasonal BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE characteristics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id_1c TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    growth_cm INTEGER,
    size TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE product_characteristic_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    characteristic_id UUID NOT NULL REFERENCES characteristics(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (product_id, characteristic_id)
);

CREATE TABLE product_prices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    link_id UUID NOT NULL REFERENCES product_characteristic_links(id) ON DELETE CASCADE,
    price_rub NUMERIC(12,2) NOT NULL,
    price_type TEXT DEFAULT 'Оптовая',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE product_stocks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    link_id UUID NOT NULL REFERENCES product_characteristic_links(id) ON DELETE CASCADE,
    stock_quantity INTEGER NOT NULL DEFAULT 0,
    next_delivery_date DATE,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE product_transit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    link_id UUID NOT NULL REFERENCES product_characteristic_links(id) ON DELETE CASCADE,
    supplier_order_id_1c TEXT,
    transit_quantity INTEGER NOT NULL DEFAULT 0,
    expected_arrival_date DATE NOT NULL,
    supplier_name TEXT,
    price_rub NUMERIC(12,2) NOT NULL,
    is_available_for_preorder BOOLEAN DEFAULT true,
    max_preorder_quantity INTEGER,
    comment TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id_1c TEXT UNIQUE,
    external_number_1c TEXT,
    user_id UUID NOT NULL REFERENCES users(id),
    client_id UUID NOT NULL REFERENCES clients(id),
    manager_id UUID REFERENCES managers(id),
    status TEXT NOT NULL DEFAULT 'draft',
    order_type TEXT NOT NULL DEFAULT 'regular',
    total_amount_rub NUMERIC(14,2) NOT NULL,
    discount_amount_rub NUMERIC(14,2) DEFAULT 0,
    final_amount_rub NUMERIC(14,2) GENERATED ALWAYS AS (total_amount_rub - discount_amount_rub) STORED,
    delivery_date DATE,
    delivery_slot TEXT CHECK (delivery_slot IS NULL OR delivery_slot IN ('first_half', 'second_half')),
    manager_contact_snapshot JSONB,
    payment_dialog_required BOOLEAN NOT NULL DEFAULT true,
    comment TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT orders_status_check CHECK (status IN (
        'draft', 'sent_to_manager', 'approved', 'rejected',
        'in_production', 'shipped', 'completed', 'canceled', 'preorder'
    )),
    CONSTRAINT orders_order_type_check CHECK (order_type IN ('regular', 'preorder'))
);

CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    link_id UUID NOT NULL REFERENCES product_characteristic_links(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    price_rub NUMERIC(12,2) NOT NULL,
    total_rub NUMERIC(14,2) GENERATED ALWAYS AS (quantity * price_rub) STORED,
    is_preorder BOOLEAN DEFAULT false,
    transit_id UUID REFERENCES product_transit(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE order_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    status TEXT NOT NULL,
    old_status TEXT,
    comment TEXT,
    details_json JSONB,
    changed_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE sync_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL,
    source TEXT NOT NULL,
    level TEXT NOT NULL,
    message TEXT NOT NULL,
    sync_type TEXT,
    status TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_external_id_1c ON orders(external_id_1c);
CREATE INDEX idx_sync_logs_created_at ON sync_logs(created_at, level);

CREATE TRIGGER trig_users_update BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trig_orders_update BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();
