# SQL-черновики схемы

**Не использовать как prod-миграции.** Канон: `documentation/05_appendix/dbdiagram_schema.dbml` и `project/database/SCHEMA_RECONCILIATION.md`.

| Файл | Содержание | Статус для R1 |
|------|------------|---------------|
| Script-1.sql | users, clients, managers, discounts | База для миграции 2.2 |
| Script-2.sql | catalog, prices, stocks, views | База для миграции 2.2 |
| Script-3.sql | orders, transit | **Устарел:** нет delivery_date/slot, manager_contact_snapshot |
| Script-4.sql | carts, content, sync_logs | carts — вне MVP; sync_logs — дополнить request_id в 2.2 |

## RLS (шаг 2.3)

| Артефакт | Назначение |
|----------|------------|
| `site/backend/alembic/versions/20260515_0002_rls_policies.py` | Политики + `app_current_user_id()` |
| `site/backend/alembic/versions/20260515_0003_api_role.py` | Login `sva_api` без BYPASSRLS |
| `run_rls_test.py` | Smoke: user A/B видят по 1 заказу, без сессии — 0 |
| `test_rls_isolation.sql` | Справочный SQL (предпочтительно `run_rls_test.py`) |
| `backup-sva-db.ps1` | Локальный бэкап PostgreSQL + медиа → `project/database/backups/` |
| `restore-sva-db.ps1` | Восстановление из `.dump` на новом ПК |

## Сиды (шаг 2.4)

| Артефакт | Назначение |
|----------|------------|
| `site/backend/scripts/seed_dev_data.py` | Данные seed (категории, товары, demo user) |
| `run_seed.py` | Запуск seed |
| `verify_seed_catalog.py` | Проверка каталога и фильтров category/color |
