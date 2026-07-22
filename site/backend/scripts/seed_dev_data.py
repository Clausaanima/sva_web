"""Idempotent dev/staging seed: demo user + catalog import from XLSX."""
from __future__ import annotations

import os
from pathlib import Path

import bcrypt
import psycopg

from scripts.import_catalog_xlsx import DEFAULT_XLSX, import_catalog
from scripts.seed_demo_orders import seed_demo_orders

# Fixed UUIDs — safe to re-run (ON CONFLICT on external_id_1c / username).
DEMO_USER_ID = "e1000001-0001-4001-8001-000000000001"
DEMO_CLIENT_ID = "e2000001-0001-4001-8001-000000000001"
DEMO_CLIENT2_ID = "e2000002-0001-4001-8001-000000000002"
E2E_SANDBOX_CLIENT_ID = "e2000003-0001-4001-8001-000000000003"
DEMO_MANAGER_ID = "e3000001-0001-4001-8001-000000000001"
DEMO_LINK_ID = "e4000001-0001-4001-8001-000000000001"
DEMO_LINK2_ID = "e4000002-0001-4001-8001-000000000002"

DEMO_USERNAME = "demo"
DEMO_PASSWORD = "SvaDemo_2026!"

STAFF_USER_ID = "e1000002-0002-4002-8002-000000000002"
STAFF_USERNAME = "staff"
STAFF_PASSWORD = "SvaStaff_2026!"

STAFF_CODES_USER_ID = "e1000003-0003-4003-8003-000000000003"
STAFF_CODES_USERNAME = "staff_codes"
STAFF_CODES_PASSWORD = "SvaStaffCodes_2026!"

STAFF_PLATFORM_USER_ID = "e1000004-0004-4004-8004-000000000004"
STAFF_PLATFORM_USERNAME = "staff_platform"
STAFF_PLATFORM_PASSWORD = "SvaPlatform_2026!"

# Legacy category ids (optional filters in old tests).
CATEGORIES: tuple[tuple[str, str, str], ...] = (
    ("seed-cat-roses", "Розы", "a1000001-0001-4001-8001-000000000001"),
    ("seed-cat-peonies", "Пионы", "a1000002-0001-4001-8001-000000000002"),
    ("seed-cat-tulips", "Тюльпаны", "a1000003-0001-4001-8001-000000000003"),
    ("seed-cat-hydrangeas", "Гортензии", "a1000004-0001-4001-8001-000000000004"),
    ("seed-cat-eustoma", "Эустомы", "a1000005-0001-4001-8001-000000000005"),
    ("seed-cat-chrysanthemums", "Хризантемы", "a1000006-0001-4001-8001-000000000006"),
    ("seed-cat-carnations", "Гвоздики", "a1000007-0001-4001-8001-000000000007"),
    ("seed-cat-alstroemeria", "Альстромерии", "a1000008-0001-4001-8001-000000000008"),
)

CAT_BY_EXT = {ext: cid for ext, _, cid in CATEGORIES}

# category, sort_order, question, answer
FAQ_ROWS: tuple[tuple[str, int, str, str], ...] = (
    (
        "access",
        1,
        "Как получить доступ в B2B-кабинет?",
        "Доступ выдаёт менеджер SVA после регистрации и проверки компании. "
        "После одобрения учётной записи войдите по имени для входа и паролю на странице «Вход». "
        "Статус «не одобрен» означает, что заявка ещё обрабатывается.",
    ),
    (
        "access",
        2,
        "Можно ли работать от нескольких юрлиц?",
        "Да. Одному пользователю могут быть привязаны несколько контрагентов. "
        "В кабинете выберите контрагента по умолчанию для оформления заказов; "
        "при оформлении заказа можно выбрать другую компанию из списка.",
    ),
    (
        "catalog",
        1,
        "Чем отличаются «В наличии» и «В пути»?",
        "«В наличии» — товары на складе, отгрузка по обычному заказу. "
        "«В пути» — предзаказ по ожидаемой поставке; такие позиции оформляются "
        "отдельным заказом и не смешиваются со складскими в одном документе.",
    ),
    (
        "catalog",
        2,
        "Как часто обновляются остатки и цены?",
        "Каталог обновляется регулярно. Остатки и цены на карточке — снимок "
        "на момент просмотра; в корзине цена фиксируется при добавлении позиции.",
    ),
    (
        "catalog",
        3,
        "Что такое ростовка и упаковка?",
        "Ростовка (например L60) — характеристика позиции. Количество в корзине "
        "меняется упаковками: шаг «+» добавляет одну пачку по регламенту товара.",
    ),
    (
        "orders",
        1,
        "Как оформить заказ?",
        "Добавьте товары в корзину → выберите раздел «В наличии» или «В пути» → "
        "«Оформить заказ». Укажите контрагента, дату и интервал доставки, адрес. "
        "После отправки заказ уходит менеджеру на согласование.",
    ),
    (
        "orders",
        2,
        "Почему склад и предзаказ нельзя оформить одним заказом?",
        "Это разные типы заказов на складе и в предзаказе. "
        "В корзине можно держать оба типа, но оформление — двумя отдельными заказами.",
    ),
    (
        "orders",
        3,
        "Как выбрать дату и время доставки?",
        "При оформлении обязательны дата доставки и интервал: первая или вторая половина дня. "
        "Минимальная дата рассчитывается автоматически по регламенту.",
    ),
    (
        "payment",
        1,
        "Какие документы формируются после заказа?",
        "Счета и отгрузочные документы выставляются после согласования с менеджером. "
        "Статус заказа можно отслеживать в кабинете в разделе «Заказы».",
    ),
    (
        "payment",
        2,
        "Как изменить или отменить заказ?",
        "После отправки заказа изменения вносит менеджер. Свяжитесь с ним в Телеграм, "
        "Ватсап или по телефону — контакты в кабинете и после оформления заказа.",
    ),
    (
        "support",
        1,
        "Не получается войти — что делать?",
        "Проверьте имя для входа и пароль. Если ошибка сохраняется, учётная запись может быть "
        "не одобрена или заблокирована — напишите менеджеру SVA.",
    ),
    (
        "support",
        2,
        "К кому обращаться по срочным вопросам?",
        "Ваш персональный менеджер указан в кабинете (вкладка «Менеджер»). "
        "Для вопросов по конкретному заказу используйте контакты на экране подтверждения.",
    ),
)


def _password_hash() -> str:
    return bcrypt.hashpw(DEMO_PASSWORD.encode(), bcrypt.gensalt()).decode()


def _db_url() -> str:
    return os.environ.get(
        "DATABASE_URL",
        "postgresql://postgres:SvaPostgres_2026!@127.0.0.1:5433/sva",
    ).replace("postgresql+psycopg://", "postgresql://")


def seed_identity_and_faq(cur: psycopg.Cursor) -> None:
    """Пользователи, контрагенты, менеджер, FAQ (без каталога)."""
    pw_hash = _password_hash()

    for sort_i, (ext, name, cid) in enumerate(CATEGORIES):
        cur.execute(
            """
            INSERT INTO categories (id, external_id_1c, name, sort_order, is_active)
            VALUES (%s, %s, %s, %s, true)
            ON CONFLICT (external_id_1c) DO UPDATE SET
                name = EXCLUDED.name, sort_order = EXCLUDED.sort_order, is_active = true
            """,
            (cid, ext, name, sort_i + 1),
        )

    staff_hash = bcrypt.hashpw(STAFF_PASSWORD.encode(), bcrypt.gensalt()).decode()
    staff_codes_hash = bcrypt.hashpw(
        STAFF_CODES_PASSWORD.encode(), bcrypt.gensalt()
    ).decode()

    cur.execute(
        """
        INSERT INTO users (
            id, username, password_hash, full_name, email,
            is_approved, is_staff, password_set_at
        )
        VALUES (%s, %s, %s, %s, %s, true, false, NOW())
        ON CONFLICT (username) DO UPDATE SET
            password_hash = EXCLUDED.password_hash,
            full_name = EXCLUDED.full_name,
            email = EXCLUDED.email,
            is_approved = true,
            is_staff = false,
            password_set_at = COALESCE(users.password_set_at, NOW())
        """,
        (
            DEMO_USER_ID,
            DEMO_USERNAME,
            pw_hash,
            "Демо Покупатель",
            "demo@sva.local",
        ),
    )

    cur.execute(
        """
        INSERT INTO users (
            id, username, password_hash, full_name, email,
            is_approved, is_staff, admin_role, password_set_at
        )
        VALUES (%s, %s, %s, %s, %s, true, true, 'full', NOW())
        ON CONFLICT (username) DO UPDATE SET
            password_hash = EXCLUDED.password_hash,
            full_name = EXCLUDED.full_name,
            email = EXCLUDED.email,
            is_staff = true,
            is_approved = true,
            admin_role = 'full',
            password_set_at = COALESCE(users.password_set_at, NOW())
        """,
        (
            STAFF_USER_ID,
            STAFF_USERNAME,
            staff_hash,
            "Сотрудник SVA (админ)",
            "staff@sva.local",
        ),
    )

    cur.execute(
        """
        INSERT INTO users (
            id, username, password_hash, full_name, email,
            is_approved, is_staff, admin_role, password_set_at
        )
        VALUES (%s, %s, %s, %s, %s, true, true, 'codes_only', NOW())
        ON CONFLICT (username) DO UPDATE SET
            password_hash = EXCLUDED.password_hash,
            full_name = EXCLUDED.full_name,
            email = EXCLUDED.email,
            is_staff = true,
            is_approved = true,
            admin_role = 'codes_only',
            password_set_at = COALESCE(users.password_set_at, NOW())
        """,
        (
            STAFF_CODES_USER_ID,
            STAFF_CODES_USERNAME,
            staff_codes_hash,
            "Сотрудник SVA (коды)",
            "staff-codes@sva.local",
        ),
    )

    platform_hash = bcrypt.hashpw(STAFF_PLATFORM_PASSWORD.encode(), bcrypt.gensalt()).decode()
    cur.execute(
        """
        INSERT INTO users (
            id, username, password_hash, full_name, email,
            is_approved, is_staff, admin_role, password_set_at
        )
        VALUES (%s, %s, %s, %s, %s, true, true, 'platform', NOW())
        ON CONFLICT (username) DO UPDATE SET
            password_hash = EXCLUDED.password_hash,
            full_name = EXCLUDED.full_name,
            email = EXCLUDED.email,
            is_staff = true,
            is_approved = true,
            admin_role = 'platform',
            password_set_at = COALESCE(users.password_set_at, NOW())
        """,
        (
            STAFF_PLATFORM_USER_ID,
            STAFF_PLATFORM_USERNAME,
            platform_hash,
            "Платформенный администратор SVA",
            "platform@sva.local",
        ),
    )

    cur.execute(
        """
        INSERT INTO clients (
            id, external_id_1c, name, full_name, client_type,
            legal_address, actual_address, is_active
        )
        VALUES (%s, %s, %s, %s, 'ЮЛ', %s, %s, true)
        ON CONFLICT (external_id_1c) DO UPDATE SET
            name = EXCLUDED.name,
            full_name = EXCLUDED.full_name,
            legal_address = EXCLUDED.legal_address,
            actual_address = EXCLUDED.actual_address,
            is_active = true
        """,
        (
            DEMO_CLIENT_ID,
            "seed-client-demo",
            "ООО Демо Флорист",
            "ООО Демо Флорист",
            "г. Москва, ул. Примерная, 1",
            "г. Москва, Складской проезд, 12, стр. 3",
        ),
    )

    cur.execute(
        """
        INSERT INTO managers (id, external_id_1c, full_name, phone, email, social_link, is_active)
        VALUES (%s, %s, %s, %s, %s, %s, true)
        ON CONFLICT (id) DO UPDATE SET
            external_id_1c = EXCLUDED.external_id_1c,
            full_name = EXCLUDED.full_name,
            phone = EXCLUDED.phone,
            email = EXCLUDED.email,
            social_link = EXCLUDED.social_link,
            is_active = true
        """,
        (
            DEMO_MANAGER_ID,
            "seed-mgr-demo",
            "Анна Демо",
            "+7 900 000-00-01",
            "manager.demo@sva.local",
            "https://t.me/sva_demo_manager",
        ),
    )

    cur.execute(
        """
        INSERT INTO clients (
            id, external_id_1c, name, full_name, client_type, inn,
            legal_address, actual_address, is_active
        )
        VALUES (%s, %s, %s, %s, 'ИП', %s, %s, %s, true)
        ON CONFLICT (external_id_1c) DO UPDATE SET
            name = EXCLUDED.name,
            full_name = EXCLUDED.full_name,
            inn = EXCLUDED.inn,
            legal_address = EXCLUDED.legal_address,
            actual_address = EXCLUDED.actual_address,
            is_active = true
        """,
        (
            DEMO_CLIENT2_ID,
            "seed-client-demo-2",
            "ИП Второй Салон",
            "Индивидуальный предприниматель Второй Салон",
            "770123456789",
            "г. Москва, ул. Цветочная, 5",
            "г. Москва, ул. Цветочная, 5, оф. 2",
        ),
    )

    cur.execute(
        """
        INSERT INTO clients (
            id, external_id_1c, name, full_name, client_type,
            legal_address, actual_address, is_active
        )
        VALUES (%s, %s, %s, %s, 'ЮЛ', %s, %s, true)
        ON CONFLICT (external_id_1c) DO UPDATE SET
            name = EXCLUDED.name,
            full_name = EXCLUDED.full_name,
            legal_address = EXCLUDED.legal_address,
            actual_address = EXCLUDED.actual_address,
            is_active = true
        """,
        (
            E2E_SANDBOX_CLIENT_ID,
            "seed-client-e2e-sandbox",
            "ООО E2E Sandbox",
            "ООО E2E Sandbox (без привязки к пользователю)",
            "г. Москва, ул. Тестовая, 1",
            "г. Москва, ул. Тестовая, 1",
        ),
    )

    cur.execute(
        """
        INSERT INTO user_client_links (id, user_id, client_id, is_default, role_in_client)
        VALUES (%s, %s, %s, true, 'buyer')
        ON CONFLICT (user_id, client_id) DO UPDATE SET is_default = EXCLUDED.is_default
        """,
        (DEMO_LINK_ID, DEMO_USER_ID, DEMO_CLIENT_ID),
    )

    cur.execute(
        """
        INSERT INTO user_client_links (id, user_id, client_id, is_default, role_in_client)
        VALUES (%s, %s, %s, false, 'buyer')
        ON CONFLICT (user_id, client_id) DO NOTHING
        """,
        (DEMO_LINK2_ID, DEMO_USER_ID, DEMO_CLIENT2_ID),
    )

    cur.execute(
        """
        INSERT INTO user_manager_links (user_id, manager_id, is_default)
        VALUES (%s, %s, true)
        ON CONFLICT (user_id, manager_id) DO UPDATE SET is_default = true
        """,
        (DEMO_USER_ID, DEMO_MANAGER_ID),
    )

    cur.execute("DELETE FROM faq")
    for category, sort_order, question, answer in FAQ_ROWS:
        cur.execute(
            """
            INSERT INTO faq (category, question, answer, sort_order, is_active)
            VALUES (%s, %s, %s, %s, true)
            """,
            (category, question, answer, sort_order),
        )


def run_seed(conn: psycopg.Connection, *, xlsx_path: Path | None = None) -> int:
    path = xlsx_path or Path(os.environ.get("CATALOG_XLSX_PATH", str(DEFAULT_XLSX)))

    with conn.cursor() as cur:
        seed_identity_and_faq(cur)

    if not path.is_file():
        raise FileNotFoundError(f"Catalog XLSX not found: {path}")
    import_catalog(conn, path)

    from psycopg.rows import dict_row

    with conn.cursor(row_factory=dict_row) as cur:
        order_count = seed_demo_orders(cur)
    return order_count


def main() -> None:
    with psycopg.connect(_db_url()) as conn:
        with conn.transaction():
            order_count = run_seed(conn)
    extra = f" · demo_orders={order_count}" if order_count else " · demo_orders=0 (нужен каталог)"
    print(
        f"Seed OK · login={DEMO_USERNAME} · password={DEMO_PASSWORD}{extra} (dev/staging only)"
    )


if __name__ == "__main__":
    main()
