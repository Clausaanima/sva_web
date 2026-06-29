# Реализованные функции MVP (корзина, профиль, FAQ, гостевой доступ)

**Дата фиксации:** 2026-05-22 (обновление: auth-flow, guest gates; CMS фаза 13 — 2026-06-28)  
**Статус:** реализовано в `site/frontend` и `site/backend`, покрыто сидами и unit-тестами API.

Связанные UX-спеки:

| Область | Документ |
|---------|----------|
| Корзина / checkout | `05_cart_and_checkout_ux.md` |
| Профиль / заказы / сводка | `06_profile_and_orders_ux.md` |
| FAQ / помощь | `07_faq_help_ux.md` |
| Auth / гость / gate | `10_auth_and_guest_access_ux.md` |
| Loading / error / maintenance | `11_feedback_loading_error_maintenance_ux.md` |
| Админ CMS (контент) | `14_admin_content_cms_ux.md` |

---

## 1. Корзина: две подстраницы

### Поведение

| Маршрут | Назначение |
|---------|------------|
| `/cart` | Редирект на вкладку с позициями или empty state |
| `/cart/in-stock` | Строки склада (`isPreorder` не задан) |
| `/cart/transit` | Предзаказ (`isPreorder: true`) |
| `/checkout?scope=in_stock` | Оформление склада (`order_type=regular`) |
| `/checkout?scope=transit` | Оформление предзаказа (`order_type=preorder`) |

Склад и «в пути» **не смешиваются** в одном `POST /api/v1/orders` (422 `MIXED_ORDER_TYPES_NOT_ALLOWED`).

### Код

| Слой | Путь |
|------|------|
| Страницы | `site/frontend/src/app/(shop)/cart/page.tsx`, `…/in-stock/page.tsx`, `…/transit/page.tsx` |
| UI | `site/frontend/src/components/features/cart/cart-view.tsx` |
| Store | `site/frontend/src/stores/cart-store.ts` (Zustand, клиент) |

---

## 2. Профиль B2B

### Вкладки `/profile`

| `tab` | URL | Содержимое |
|-------|-----|------------|
| `stats` (default) | `/profile` | Дашборд закупок |
| `account` | `?tab=account` | ФИО, email, телефон |
| `clients` | `?tab=clients` | Контрагенты, default для checkout |
| `orders` | `?tab=orders` или `/orders` | История заказов |
| `faq` | `?tab=faq` | Тот же `FaqView`, что на `/faq` |
| `manager` | `?tab=manager` | Контакты менеджера |
| `security` | `?tab=security` | Выход |

### API

| Метод | Путь | Назначение |
|-------|------|------------|
| GET | `/api/v1/me` | Профиль + `default_client_id` |
| PATCH | `/api/v1/me` | `full_name`, `email`, `phone` |
| GET | `/api/v1/me/stats` | Сводка закупок, топ товаров |
| GET | `/api/v1/me/manager` | Менеджер по умолчанию |
| GET | `/api/v1/clients` | Список контрагентов |
| PATCH | `/api/v1/clients/{client_id}/default` | Контрагент для checkout |
| GET | `/api/v1/orders` | Список заказов |
| GET | `/api/v1/orders/{order_id}` | Детали + `items[]` (состав) |

После `PATCH /me` и смены default — повторный `set_rls_user` в той же сессии (сброс `SET LOCAL` после `commit`).

### Код

| Слой | Путь |
|------|------|
| Страница | `site/frontend/src/app/(account)/profile/page.tsx` |
| Оболочка | `profile-view.tsx`, `profile-tabs.tsx` |
| Сводка | `profile-stats-dashboard.tsx`, `lib/profile/stats-api.ts` |
| Заказы | `orders-list-view.tsx`, `order-history-row.tsx` |
| Checkout | `resolveDefaultClientId()` в `lib/profile/api.ts` |

### Сиды

`site/backend/scripts/seed_dev_data.py` — два контрагента у `demo`, заказы для статистики.

### Тесты

`site/backend/app/tests/test_users.py`, `test_orders.py` (поле `items`).

---

## 3. FAQ из базы данных

### API

`GET /api/v1/faq` — **без авторизации**, ответ `{ categories: [{ id, title, items[] }] }`.

Чтение через `get_admin_db` (публичный контент); таблица `faq` с `GRANT SELECT` для `sva_app` / `sva_api`.

### Миграция

- `site/backend/alembic/versions/20260520_0007_faq.py`
- SQL: `alembic/versions/sql/007_faq.up.sql`

### Код

| Слой | Путь |
|------|------|
| API | `app/api/v1/faq.py`, `app/repositories/faq.py`, `app/schemas/faq.py` |
| Страница | `site/frontend/src/app/(shop)/faq/page.tsx` |
| UI | `components/features/faq/faq-view.tsx` |
| Клиент | `lib/faq/api.ts`, `lib/faq/highlight.tsx` |
| Навигация | `config/navigation.ts` — **Помощь** → `/faq` |

### UX

- Поиск с подсветкой совпадений
- Категории (sidebar desktop / chips mobile)
- Аккордеон вопрос–ответ
- Блок «Не нашли ответ?» — менеджер после входа
- **Гидрация:** `useClientSession()` (`lib/auth/use-client-session.ts`) — сессия только после mount, без mismatch SSR

### Сиды

`FAQ_ROWS` в `seed_dev_data.py` (12 вопросов, 5 категорий).

### Тесты

`site/backend/app/tests/test_faq.py`

---

## 4. Главная `/`

| Блок | Путь кода |
|------|-----------|
| Страница | `app/page.tsx`, `components/features/home/home-view.tsx` |
| Hero, категории, баннеры «Главное», FAQ, footer | `home-hero.tsx`, `home-category-chips.tsx`, `home-banners-section.tsx`, `home-faq-preview.tsx`, … |
| API баннеров | `GET /api/v1/banners` — до 3 активных карточек |
| UX-спека | `09_home_page_ux.md` |

---

## 5. Навигация MVP (факт)

`MAIN_NAV` (5 пунктов): Главная, Каталог, Корзина, **Помощь** (`/faq`), Профиль.

---

## 6. Гостевой доступ и auth-flow

### Поведение

| Сценарий | Реализация |
|----------|------------|
| Публично | `/`, `/catalog`, `/catalog/[id]` (in_stock), `/faq`, auth-страницы |
| Только Auth | `/transit`, `/cart`, `/checkout`, `/orders`, `/profile` → middleware → `/auth-required` |
| Добавить в корзину (гость) | `useRequireAuth` → gate `reason=cart` |
| Nav корзина/профиль (гость) | `GuestAwareNavLink` |
| Регистрация | `/register` + `NEXT_PUBLIC_YANDEX_REGISTRATION_FORM_URL` (или `NEXT_PUBLIC_YANDEX_FORM_URL`) |
| Опрос клиентов | `/anketa`, вкладка кабинета «Опрос» + `NEXT_PUBLIC_YANDEX_QUALITY_SURVEY_FORM_URL` |
| Legal (черновики) | `/privacy`, `/cookie`, `/terms`, `/offer`, `/rekvizity`; `SiteFooter`; cookie-баннер; тексты в `documentation/01_business/legal/` |
| Сброс пароля | `/forgot-password` + `GET /api/v1/meta/company/managers` |
| 401 API | `lib/api/client.ts` → `/auth-required` |

### Код

| Слой | Путь |
|------|------|
| Политика | `lib/auth/access.ts`, `middleware.ts` |
| Страницы | `app/(auth)/login`, `register`, `forgot-password`, `auth-required` |
| UI | `components/features/auth/*`, `layout/guest-aware-nav-link.tsx` |
| API клиент менеджеров | `lib/auth/public-managers-api.ts` |
| Backend | `app/api/v1/company_meta.py` (`/managers`, `/stats`) |

### Mobile

См. `10_auth_and_guest_access_ux.md` §2–3, §7 — full-width CTA, iframe 70vh, `tel:` менеджеров, bottom-nav gate.

---

## 7. Состояния UI и техработы

| Функция | Код |
|---------|-----|
| Loading / error / empty | `components/feedback/*` |
| Route boundaries | `app/loading.tsx`, `error.tsx`, `not-found.tsx`, сегменты `(shop)`/`(account)` |
| Maintenance | `NEXT_PUBLIC_MAINTENANCE_*`, `/maintenance`, `lib/feedback/maintenance.ts` |

Спека: `11_feedback_loading_error_maintenance_ux.md`.

---

## 8. Админ-панель контента (CMS, фаза 13)

### Доступ

| Роль | Поведение |
|------|-----------|
| `admin_role = full` + `is_staff` | Раздел **Контент сайта** в `/admin` |
| `admin_role = codes_only` | Только B2B-доступ; `/admin/content/*` недоступен |

### Маршруты UI

| Маршрут | Назначение |
|---------|------------|
| `/admin/content` | Обзор: метрики, audit, быстрые ссылки |
| `/admin/content/products` | Список товаров с фильтрами в URL |
| `/admin/content/products/new` | Мастер создания товара |
| `/admin/content/products/[id]` | Карточка: основное, фото, витрина, 1С |
| `/admin/content/categories` | Категории: порядок, активация |
| `/admin/content/faq` | FAQ для `/faq` |
| `/admin/content/banners` | Баннеры блока «Главное» на `/` |
| `/admin/content/help` | Инструкция в UI |

### API

Префикс `/api/v1/admin/content/*` — товары, изображения, категории, FAQ, баннеры, overview.  
Публично: `GET /api/v1/banners`, `GET /api/v1/faq` (без авторизации).

### Код

| Слой | Путь |
|------|------|
| Backend router | `app/api/v1/admin_content.py`, `app/api/v1/banners.py` |
| Service / repo | `app/services/admin_content_service.py`, `app/repositories/admin_content.py` |
| Frontend shell | `components/features/admin/admin-shell.tsx`, `lib/admin/nav.ts` |
| Редакторы | `content-products-list-view.tsx`, `product-editor-view.tsx`, `categories-editor-view.tsx`, `faq-editor-view.tsx`, `banners-editor-view.tsx` |
| Клиент | `lib/admin/content/api.ts`, `queries.ts` |

### Инструкции

- В UI: `AdminHowTo` на каждом экране, `/admin/content/help`, `/admin/help`
- Регламенты: `documentation/04_operations/19_content_admin_manager_guide_v1.md`, `18_admin_panel_manager_guide_v1.md` §10

### Тесты

`site/backend/app/tests/test_admin_content.py`, `test_admin_content_contract.py` (unit + contract paths; integration при полном pytest с БД).

---

## 9. Чеклист регрессии (ручной)

- [ ] `/cart/in-stock` и `/cart/transit` при смешанной корзине
- [ ] Checkout по `scope`, остаток второй секции в корзине
- [ ] Профиль: сводка, смена default, PATCH данных
- [ ] Заказы: «Показать состав», позиции из API
- [ ] `/faq` без входа; `?tab=faq` в профиле; пункт «Помощь» в nav
- [ ] Нет hydration warning на FAQ в профиле
- [ ] Главная `/`: hero, категории, баннеры «Главное» (если есть активные), FAQ-превью; новинки/хиты после входа
- [ ] **Guest:** каталог и PDP без cookie; transit/cart → auth-required
- [ ] **Guest mobile:** bottom-nav корзина/профиль → gate; кнопки не обрезаны
- [ ] **Register:** iframe на 390px; fallback без env
- [ ] **Forgot-password:** менеджеры с телефоном, tap-to-call
- [ ] **Login:** forgot + register; redirect `?from=`
- [ ] **CMS:** staff `full` — товар + фото, FAQ на `/faq`, порядок категорий в каталоге
- [ ] **CMS RBAC:** `codes_only` не видит «Контент сайта»
- [ ] **CMS баннеры:** сохранение в админке → блок «Главное» на `/`

---

## SourceOfTruth

- `documentation/05_appendix/openapi_sva_v1.yaml`
- `documentation/03_integration/06_backend_endpoints_catalog.md`

## SyncWithMaster

- Согласовано с разделами корзины, кабинета и FAQ в `01_site_pages_structure.md`.
