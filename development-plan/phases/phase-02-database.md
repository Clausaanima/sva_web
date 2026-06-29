# Фаза 2 — База данных

**Цель фазы:** PostgreSQL-схема, миграции и RLS соответствуют master и готовы для backend.

**Предусловия:** фаза 1 (матрица статусов и сущности заказа согласованы).

**Следующая фаза:** [Фаза 3 — Backend](phase-03-backend.md)

---

## 2.1 Сверка схемы

**Документы:**
- `documentation/02_architecture/05_database_erd_and_schema.md`
- `documentation/05_appendix/dbdiagram_schema.dbml`
- `project/database/scripts/Script-1.sql` … `Script-4.sql`

**Действия:**
1. Таблица за таблицей: ERD ↔ DBML ↔ SQL-черновики.
2. Расхождения: либо правка DBML+ERD (канон), либо пометка «Script-N устарел».
3. Особое внимание: `orders`, `order_items`, `order_status_history`, `product_transit`, `external_id_1c`.

**Проверки:**
- [ ] Все сущности из master §6 присутствуют
- [ ] Поля delivery slot в `orders` согласованы с OpenAPI
- [ ] Нет «лишних» таблиц только в SQL-черновиках без ERD

**Дальше:** → **2.2**

---

## 2.2 Миграции

**Документы:**
- `documentation/02_architecture/05_database_rls_backup_migrations.md`
- `documentation/02_architecture/05_database_erd_and_schema.md`

**Действия:**
1. Выберите инструмент миграций (Alembic / SQL migrate — зафиксируйте в backend README).
2. Создайте начальную миграцию из канонической схемы (не из устаревших Script-N).
3. Проверьте `up` и `down` на пустой БД локально.

**Проверки:**
- [ ] `up` на чистой БД создаёт все таблицы
- [ ] `down` откатывает без orphan objects
- [ ] Версия миграции записана в репозитории

**Артефакты:** папка миграций в `site/backend/` (или `project/database/migrations/` — зафиксируйте одно место).

**Дальше:** → **2.3**

---

## 2.3 RLS

**Документы:**
- `documentation/02_architecture/05_database_rls_backup_migrations.md`
- `documentation/04_operations/09_security_standards.md`

**Действия:**
1. Опишите политики RLS для `orders`, `clients`, `user_client_links`.
2. Реализуйте в миграции.
3. Тест: пользователь A не видит заказы пользователя B.

**Проверки:**
- [ ] RLS включён на чувствительных таблицах
- [ ] Роль `service` / backend bypass документирован
- [ ] Тестовый SQL или автотест подтверждает изоляцию

**Дальше:** → **2.4**

---

## 2.4 Сиды

**Документы:**
- `documentation/06_page_descriptions/01_site_pages_structure.md` (§2.1 заглушки категорий/цветов)
- `site/resources/images/` (1.jpg, 2.jpg, 3.jpg)

**Действия:**
1. Создайте seed: категории-заглушки, 10–20 товаров, цены, остатки, 1–2 transit.
2. Тестовый пользователь + привязка к `clients`.
3. Документируйте логин/пароль seed только для dev/staging (не prod).

**Проверки:**
- [ ] Каталог на API отдаёт данные после seed
- [ ] Фильтры по категории и цвету возвращают ожидаемые subset
- [ ] Seed идемпотентен (повторный запуск без дублей)

**Дальше:** → [Фаза 3](phase-03-backend.md) **3.1**
