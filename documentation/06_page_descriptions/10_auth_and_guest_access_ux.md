# Авторизация, гостевой доступ и gate-экраны — UX

**Дата фиксации:** 2026-05-22  
**Статус:** реализовано в `site/frontend` + `site/backend`

Связанные документы: матрица §8 в `01_site_pages_structure.md`, middleware в `08_frontend_nextjs_architecture.md`.

---

## 1. Политика доступа (канон)

| Уровень | Описание |
|---------|----------|
| **Guest** | Неавторизованный посетитель: просмотр витрины без заказов |
| **Auth** | Одобренный B2B-пользователь: корзина, transit, checkout, кабинет |

Источник правил на фронте: `site/frontend/src/lib/auth/access.ts` (`GUEST_PUBLIC_PATH_PREFIXES`, `SESSION_REQUIRED_PREFIXES`).  
Проверка на edge: `site/frontend/src/middleware.ts`.

### 1.1 Публичные маршруты (Guest + Auth)

| Маршрут | Назначение |
|---------|------------|
| `/` | Главная |
| `/catalog`, `/catalog/[id]` | Склад «В наличии», PDP (`scope=in_stock`) |
| `/faq` | Помощь |
| `/login` | Вход |
| `/register` | Заявка (Яндекс.Форма) |
| `/forgot-password` | Сброс пароля → контакты менеджеров |
| `/auth-required` | Gate: нужен вход |
| `/maintenance` | Техработы (при включённом режиме) |
| `/welcome` | Первый вход по инвайт-ссылке (проектирование — `12_invite_first_login_ux.md`) |

### 1.2 Только Auth (middleware → `/auth-required`)

| Префикс | `reason` в query |
|---------|------------------|
| `/transit` | `transit` |
| `/cart`, `/checkout` | `cart` / `checkout` |
| `/orders` | `orders` |
| `/profile` | `profile` |

После входа пользователь возвращается на `from` (если передан и безопасен).

### 1.3 Действия без полного redirect

| Действие | Guest | Поведение |
|----------|-------|-----------|
| «Добавить в корзину» (PLP / PDP) | — | `useRequireAuth` → `/auth-required?reason=cart` |
| PDP с `scope=transit` | — | редирект на auth-required (`reason=transit`) |
| Пункты nav «Корзина», «Профиль» | — | `GuestAwareNavLink` → auth-required |
| API 401 | — | клиент → `/auth-required` (не `/login`) |

---

## 2. Страницы auth-flow

Общий layout: `(auth)/layout.tsx` — центрирование, `px-4 py-8`, переключатель темы справа сверху.

### 2.1 `/login`

| Элемент | Desktop | Mobile (≤767px) |
|---------|---------|-----------------|
| Контейнер | `max-w-sm`, по центру | та же ширина, поля на всю ширину |
| Поля | `min-h-10`, крупный tap-target | то же; Enter отправляет форму |
| CTA submit | полная ширина кнопки | полная ширина |
| Ссылки снизу | `AuthPageLinks`: «Забыли пароль?», outline «Заявка» `w-full` | колонка, без горизонтального скролла |
| Redirect | `?from=` → целевой URL после успеха; иначе `/catalog` | то же |

Код: `login/page.tsx`, `login-form.tsx`, `auth-page-links.tsx`.

### 2.2 `/register`

| Элемент | Desktop | Mobile |
|---------|---------|--------|
| Контейнер | `max-w-2xl` | на всю ширину с `px-4`, iframe не обрезается |
| iframe Яндекс.Формы | `min-h: min(70vh, 640px)` | **70vh** — форма занимает экран, прокрутка внутри iframe |
| Fallback без URL | текст + ссылка на `/forgot-password` | читаемый блок, кнопки столбцом |
| Низ страницы | «Войти» + «Каталог без входа» | на узком: `flex-col`; с `sm:` — row по центру |
| Env | `NEXT_PUBLIC_YANDEX_FORM_URL` (embed URL) | см. `site/frontend/.env.example` |

Код: `register-view.tsx`, `lib/auth/registration.ts`.

### 2.3 `/forgot-password`

| Элемент | Desktop | Mobile |
|---------|---------|--------|
| Текст | объяснение: сброс только через менеджера | тот же, `text-sm`, межстрочный интервал |
| Список менеджеров | карточки в колонку, `tel:` / `mailto:` | **тап по телефону** → нативный звонок; иконка `Phone` 14px |
| Состояния | `LoadingState` compact / `ErrorState` + retry | не перекрывает bottom-nav (`pb` у shop layout) |
| API | `GET /api/v1/meta/company/managers` (без auth) | |

Код: `forgot-password-view.tsx`, `lib/auth/public-managers-api.ts`.

### 2.4 `/auth-required`

| Элемент | Desktop | Mobile |
|---------|---------|--------|
| Иллюстрация + заголовок | `max-w-md`, центр | `text-xl` → `sm:text-2xl` |
| Тексты | `AUTH_GATE_COPY[reason]` | те же 6 вариантов (`default`, `cart`, `transit`, …) |
| Кнопки | столбец: «Войти» (primary), «Заявка» (outline) | **full-width**, зазор 8px — удобно большим пальцем |
| Третья ссылка | «Продолжить каталог» | не конкурирует с bottom-nav (отступ снизу layout) |

Query: `?from=/transit&reason=transit`.

Код: `auth-required-view.tsx`.

---

## 3. Навигация и главная (гость)

### 3.1 Bottom-nav / header (mobile)

Пять пунктов `MAIN_NAV` всегда видны. Для гостя:

| Пункт | href фактический |
|-------|------------------|
| Главная, Каталог, Помощь | как в конфиге |
| Корзина, Профиль | `/auth-required?reason=cart|profile` |

Не показывать «пустую» корзину гостю — сразу gate с понятным текстом.

### 3.2 Главная `/`

| Блок | Guest mobile |
|------|----------------|
| Hero CTA | «Смотреть каталог» → `/catalog` (без login gate) |
| «Цветы в пути» | → `auth-required` (`transit`) |
| Быстрый старт | `hrefGuest`: каталог открыт, transit/profile — gate |
| Промо гость | «Заявка» + «Уже есть логин» — столбец на узком экране |
| Команда | «Войти» + «Заявка» — `flex-col` → `sm:flex-row` |

Спека главной: `09_home_page_ux.md`.

---

## 4. Каталог и PDP (гость)

См. дополнения в `02_catalog_in_stock_ux.md`, `04_product_detail_pdp_ux.md`, `03_transit_catalog_ux.md`.

| Сценарий | Mobile |
|----------|--------|
| PLP «Добавить» | для гостя кнопка **«Войти»** (не степпер количества) |
| PLP фильтры | bottom-sheet / fullscreen — без изменений для гостя |
| PDP in_stock | просмотр галереи, variant picker; CTA «Войти» или gate при «В корзину» |
| PDP transit URL | middleware/guard до отрисовки — гость не видит transit PDP |

---

## 5. API (публичные meta)

| Метод | Путь | Назначение |
|-------|------|------------|
| GET | `/api/v1/meta/company/stats` | KPI на главной (без auth) |
| GET | `/api/v1/meta/company/managers` | Список активных менеджеров для forgot-password |

Backend: `app/api/v1/company_meta.py`.  
Тест: `test_company_stats.py` (stats); managers — добавить при расширении регрессии.

---

## 6. Сквозные состояния UI (loading / error / maintenance)

| Артефакт | Назначение | Mobile |
|----------|------------|--------|
| `LoadingState`, `ErrorState`, `EmptyState` | сегменты shop/account | `compact` на auth и в списках |
| `app/loading.tsx`, `error.tsx`, `not-found.tsx` | route-level | короткий текст, без layout shift |
| `/maintenance` | `NEXT_PUBLIC_MAINTENANCE_MODE` | полноэкранное сообщение, exempt: login/register/faq |

Компоненты: `site/frontend/src/components/feedback/*`, стили `async-states.css`.

---

## 7. Чеклист приёмки (desktop + phone)

### Guest

- [ ] `/catalog` и PDP `in_stock` открываются без cookie
- [ ] `/transit`, `/cart`, `/profile` → `/auth-required` с корректным `reason`
- [ ] Bottom-nav: корзина/профиль у гостя → gate, не 404
- [ ] «Добавить» на карточке → gate; на телефоне кнопки не обрезаны safe-area

### Auth-flow

- [ ] Login: forgot + register ссылки, redirect `from`
- [ ] Register: iframe прокручивается на 390×844; fallback без env
- [ ] Forgot-password: `tel:` звонок с iOS/Android; список менеджеров из API
- [ ] Auth-required: две full-width CTA, ссылка в каталог

### Регрессия

- [ ] Сессия есть: `/login` без `from` → `/catalog`
- [ ] Maintenance: публичные auth/faq доступны; shop → `/maintenance`
- [ ] Нет horizontal scroll на auth-страницах при 320px ширине

---

## SourceOfTruth

- `site/frontend/src/lib/auth/access.ts`
- `site/frontend/src/middleware.ts`
- `documentation/05_appendix/openapi_sva_v1.yaml` — `/api/v1/meta/company/*`
