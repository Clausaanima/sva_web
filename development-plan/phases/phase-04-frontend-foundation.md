# Фаза 4 — Frontend: фундамент

**Цель фазы:** инфраструктура UI готова — стек, API-клиент, layout, навигация.

**Предусловия:** фаза 3.2+ (auth API доступен) или mock по OpenAPI.

**Следующая фаза:** [Фаза 5 — Экраны](phase-05-frontend-pages.md)

---

## 4.1 Зависимости

**Документы:**
- `documentation/02_architecture/ADR-005_nextjs_frontend.md`
- `documentation/03_integration/08_frontend_nextjs_architecture.md`
- `site/frontend/package.json`

**Действия:**
1. Установите: `@tanstack/react-query`, `zustand`, `zod` (валидация форм).
2. Инициализируйте shadcn/ui (CLI) с `components.json`, тема под токены SVA.
3. Зафиксируйте версии в `package-lock.json`.

**Проверки:**
- [ ] `npm run build` после установки
- [ ] Нет `fonts.googleapis.com` в `layout.tsx`
- [ ] `package.json` соответствует ADR (не только next+tailwind)

**Дальше:** → **4.2**

---

## 4.2 Codegen

**Документы:**
- `documentation/05_appendix/openapi_sva_v1.yaml`
- `site/frontend/README.md`

**Действия:**
1. Добавьте `orval.config.ts` (или `openapi-typescript` + скрипт).
2. `npm run generate:api` → `src/lib/api/generated/`.
3. Обёртка `fetch` с base URL из env и подстановкой Bearer.

**Проверки:**
- [ ] Генерация детерминирована (повторный run без diff или с ожидаемым diff)
- [ ] Типы заказа включают `delivery_slot`, `manager_contact`
- [ ] CI может вызвать `generate:api` (скрипт в package.json)

**Артефакты:** `orval.config.ts`, `src/lib/api/`

**Дальше:** → **4.3**

---

## 4.3 Дизайн-токены

**Документы:**
- `documentation/07_style_guide/style-guide.md`
- `site/frontend/src/app/globals.css`
- `documentation/07_style_guide/catalog-page.html`

**Действия:**
1. Сверьте `:root` в `globals.css` с style guide (цвета, radius, stroke).
2. Положите шрифты в `public/fonts/`, подключите `@font-face` (Geist, Circe — или fallback до получения файлов).
3. Скопируйте/слинкуйте `site/resources/brand/` → `public/brand/`.

**Проверки:**
- [ ] Тёмная тема по умолчанию
- [ ] Контраст текста WCAG AA на primary surfaces
- [ ] Скроллбар из §2.3.0.1 page structure (Firefox + WebKit)

**Дальше:** → **4.4**

---

## 4.4 Структура

**Документы:** `documentation/03_integration/08_frontend_nextjs_architecture.md` (Repository layout)

**Действия:**
1. Создайте:
   - `src/components/ui/` (shadcn)
   - `src/components/features/`
   - `src/lib/api/`, `src/lib/auth/`, `src/stores/`
2. Route groups: `src/app/(auth)/`, `(shop)/`, `(account)/`.

**Проверки:**
- [ ] Импорты через alias `@/` (настроен в tsconfig)
- [ ] Нет бизнес-логики в `components/ui/`

**Дальше:** → **4.5**

---

## 4.5 Layout и навигация

**Документы:**
- `documentation/06_page_descriptions/01_site_pages_structure.md` (§1)
- `documentation/07_style_guide/style-guide.md`

**Действия:**
1. `RootLayout`: header desktop, bottom-nav mobile (`<768px`).
2. Пункты: Главная, Каталог, Корзина, Профиль — активное состояние по pathname.
3. Placeholder-страницы для каждого маршрута.

**Проверки:**
- [ ] Desktop: nav в header, sticky
- [ ] Mobile: bottom-nav fixed, 4 пункта, без дубля полного меню в header
- [ ] `lang="ru"` на `<html>`
- [ ] Active state синхронен с маршрутом

**Дальше:** → **4.6**

---

## 4.6 API client

**Документы:** `site/frontend/.env.example`, `10_auth_and_guest_access_ux.md`

**Действия:**
1. React Query `QueryClientProvider` в layout.
2. Хук `useApiClient()` с токеном из auth store/cookie.
3. Обработка 401 → redirect `/auth-required` (не `/login`).

**Проверки:**
- [ ] Запрос к `/health` или `/catalog` с dev API успешен
- [ ] Ошибка сети показывает понятное сообщение на русском
- [ ] 401 на защищённом действии ведёт на gate с `from`

**Дальше:** → **4.7**

---

## 4.7 Middleware

**Документы:** `08_frontend_nextjs_architecture.md`, `10_auth_and_guest_access_ux.md`

**Действия:**
1. `src/middleware.ts`: защита префиксов `transit`, `cart`, `checkout`, `orders`, `profile`.
2. Публичные: `/`, `/catalog`, `/faq`, `(auth)/*`, `/maintenance` (exempt при техработах).
3. Guest на закрытый путь → `/auth-required?from=&reason=`.

**Проверки:**
- [ ] Без сессии `/catalog` и `/faq` открываются
- [ ] Без сессии `/transit` и `/cart` → `/auth-required`
- [ ] С сессией `/login` без `from` → `/catalog`
- [ ] Matcher не ломает статику `/_next`, `/brand`
- [ ] **Mobile:** тот же redirect при tap bottom-nav «Корзина» у гостя

**Готово когда:** можно начинать экраны фазы 5.

**Дальше:** → [Фаза 5](phase-05-frontend-pages.md) **5.1**
