# Фаза 13 — Админ-панель контента (CMS)

**Цель фазы:** дать сотрудникам SVA удобный адаптивный интерфейс для редактирования каталога, фото, FAQ и категорий — с инструкциями, подсказками и предупреждениями.

**Предусловия:**

- Epic E01 (`/admin` B2B) реализован.
- Желательно: фаза **12.7** (RBAC `full` / `codes_only`).
- Канон UX: `documentation/06_page_descriptions/14_admin_content_cms_ux.md`.
- Эпик: `documentation/planning/epic_e02_staff_content_admin_cms.md`.

**Не в scope фазы (на момент старта):** S3 (фаза 10), редактирование цен/остатков. Баннеры — шаг **13.9** (реализовано).

---

## 13.1 Контракт OpenAPI (CM1)

**Документы:** `openapi_sva_v1.yaml`, `14_admin_content_cms_ux.md` §9

**Действия:**

1. Добавить tag `AdminContent` и пути `/api/v1/admin/content/*`.
2. Схемы: `AdminProductListItem`, `AdminProductDetail`, `AdminProductUpdate`, `AdminProductCreate`, `AdminProductImage`, `AdminCategory`, `AdminFaqItem`, `AdminContentOverview`.
3. Зафиксировать матрицу полей **web-editable vs 1С-readonly** в description схем.
4. `npm run generate:api` во frontend.

**Проверки:**

- [x] OpenAPI валидируется; нет breaking change публичного `/catalog`
- [x] Контракт согласован с PO (список editable полей) — матрица в `14_admin_content_cms_ux.md` §9

**Дальше:** → **13.2**

---

## 13.2 Backend: CRUD товаров, категорий, FAQ (CM2)

**Действия:**

1. `app/api/v1/admin_content.py` + регистрация в `router.py`.
2. `app/services/admin_content_service.py`, `app/repositories/admin_content.py`.
3. Products: list (фильтры `q`, `category_id`, `has_photo`, `is_active`), get, create, patch.
4. Categories: list, create, patch; delete только без товаров.
5. FAQ: list, create, patch, delete (soft: `is_active=false` предпочтительнее).
6. Duplicate name check на create product.
7. Audit: `admin_audit_log` для всех мутаций.
8. `require_admin_role('full')` на всех эндпоинтах.

**Проверки:**

- [x] `pytest app/tests/test_admin_content.py`
- [x] 403 для не-staff (B2B demo)
- [x] RLS: admin DB session (`get_admin_db`)

**Дальше:** → **13.3**

---

## 13.3 Backend: загрузка и управление фото (CM3)

**Действия:**

1. `POST /admin/content/products/{id}/images` — `multipart/form-data`, лимит 5 МБ, типы jpeg/png/webp.
2. Pillow: опциональный ресайз max 1600px, сохранение в `frontend/public/catalog/{product_id}/`.
3. `PATCH .../images/order`, `PATCH .../image/{id}` (`is_main`), `DELETE`.
4. Уникальность `image_path`; при удалении — файл с диска.
5. Purge Redis `catalog:facets:*` после мутаций фото.
6. Env `CATALOG_PUBLIC_DIR` (как в `import_product_images.py`).

**Проверки:**

- [x] Upload 3 файла → `GET /api/v1/catalog/{id}/images` публично OK
- [x] Главное фото = `is_main` + минимальный `sort_order`
- [x] Unit: лимит размера, недопустимый MIME → 400

**Дальше:** → **13.4**

---

## 13.4 Frontend: shell v2 и навигация (CM4)

**Документы:** `14_admin_content_cms_ux.md` §2, `style-guide.md`

**Действия:**

1. Рефактор `AdminShell`: sidebar (desktop), drawer (mobile), группы меню B2B / Контент / Справка.
2. Скрывать «Контент сайта» при `admin_role !== full` (после 12.7).
3. Маршруты `(admin)/admin/content/**`.
4. Общие компоненты: `AdminPageHeader`, `AdminHowTo` (сворачиваемая инструкция), `AdminConfirmDialog`, `AdminFieldHint`.
5. `lib/admin/content/queries.ts` — TanStack Query.

**Проверки:**

- [x] Mobile 375px: меню, нет horizontal scroll
- [x] `npm run lint`

**Дальше:** → **13.5**

---

## 13.5 UI: список товаров (CM5)

**Действия:**

1. `ProductsListView`: таблица desktop / cards mobile.
2. Фильтры в URL: `q`, `category`, `has_photo`, `flags`.
3. Колонки: миниатюра, имя, категория, упаковка, статус фото, флаги.
4. CTA «Добавить товар» → `/admin/content/products/new`.
5. Блок `AdminHowTo` по UX §4.1.

**Проверки:**

- [x] Поиск находит кириллицу и латиницу
- [x] Фильтр «без фото» корректен
- [x] `data-testid="admin-content-products-list"`

**Дальше:** → **13.6**

---

## 13.6 UI: карточка товара и фото (CM6) 👤

**Ядро фазы.** UX §5.

**Действия:**

1. `ProductEditorView` с вкладками: Основное, Фото, Витрина, Синхронизация 1С.
2. Форма: react-hook-form + zod; guard несохранённых изменений.
3. Вкладка Фото: dropzone, превью каталога/PDP, drag-sort (`@dnd-kit` или аналог), lightbox.
4. Mobile: input `capture="environment"` для камеры.
5. Read-only блок вариантов (цена/остаток) из API.
6. Toast + ссылка «Посмотреть на сайте» → `/catalog/products/{id}`.
7. Wizard создания товара (2 шага).

**Проверки:**

- [x] E2E: staff upload → фото на PLP
- [x] Предупреждения: нет фото, дубликат имени, деактивация
- [x] 👤 handoff: `owner-verification-gates.md` §13.6

**Дальше:** → **13.7**

---

## 13.7 UI: редактор FAQ (CM7)

**Документы:** `07_faq_help_ux.md`, UX §7

**Действия:**

1. `FaqEditorView`: категории слева, список вопросов, inline edit.
2. Аккордеон-превью как `FaqView`.
3. CRUD через admin content API; invalidate `faq` query + Redis.
4. `AdminHowTo` по UX §7.

**Проверки:**

- [x] Новый вопрос виден на `/faq` без перезапуска dev
- [x] Деактивированный вопрос скрыт

**Дальше:** → **13.8**

---

## 13.8 Категории, обзор, документация (CM8)

**Действия:**

1. `CategoriesEditorView`: drag sort, activate/deactivate.
2. `ContentOverviewView`: виджеты метрик (без фото, неактивные, FAQ drafts).
3. `documentation/04_operations/19_content_admin_manager_guide_v1.md`.
4. Расширить `/admin/help` ссылкой на контент-инструкцию.
5. Обновить `18_admin_panel_manager_guide_v1.md` — оглавление разделов.

**Проверки:**

- [x] Guide 19 покрывает типовой день сотрудника
- [x] Overview метрики совпадают с API

**Дальше:** → **13.9** (опционально) или закрытие фазы

---

## 13.9 Баннеры главной (опционально, post-MVP)

**Предусловие:** Alembic-миграция `banners` (сейчас только в `project/database/scripts`).

**Действия:**

1. Таблица `banners`: title, subtitle, image_url, link_url, sort_order, is_active, valid_from/to.
2. Admin CRUD + превью главной.
3. Подключить к `HomeView` вместо заглушек.

**Проверки:**

- [x] Баннер на `/` меняется после сохранения в админке

---

## 13.10 Закрытие фазы

**Действия:**

1. Полный прогон: `ruff`, `pytest`, `npm run lint`, `npm run test`, e2e admin content (или ручной чеклист 👤).
2. Обновить `08_implemented_mvp_features.md`.
3. 👤 PO sign-off по чеклисту UX §10.

**Проверки (технические, агент):**

- [x] `npm run lint`, `npm run test` (frontend)
- [x] `pytest app/tests` с `SVA_SKIP_INTEGRATION=1` (28 passed)
- [x] `test_admin_content*.py` — contract + banner CRUD
- [x] `08_implemented_mvp_features.md` §8 CMS
- [ ] e2e admin content — отдельного spec нет; ручной чеклист 👤 ниже

**Проверки (👤 PO):** см. `owner-verification-gates.md` §13.10

**Критерий готовности фазы:**

- Сотрудник без SQL редактирует товар, фото и FAQ с телефона и desktop.
- Инструкции встроены в UI и в guide 19.
