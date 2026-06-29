# Фаза 11 — Architecture hardening (кэш, cookies, SSR, производительность)

**Цель фазы:** довести web-контур до production-grade: безопасная сессия, предсказуемый кэш, быстрый первый экран, меньше нагрузки на PostgreSQL — **без поломки контракта API v1**.

**Предусловия:**
- Фаза 4 baseline (Next.js, API client, TanStack Query).
- Фаза 5: login (**5.1**), главная и FAQ (**страницы есть**).
- Для шага **11.10**: staging-контур (**8.1**) или локальный `docker compose` с Redis.

**Решения владельца (зафиксированы 2026-06-10):**

| Тема | Решение |
|------|---------|
| Номер фазы | **11** (фаза 9 = CI/CD, не смешиваем) |
| Сессия / cookies | **HttpOnly через Next.js** (Route Handlers, BFF-lite) |
| Redis | **На staging** для facets, FAQ, company stats; **остатки не кэшировать** |
| SSR (первая волна) | **Главная + FAQ** (каталог — следующая волна, шаг 11.9) |
| Остатки (stock) | **Никогда не кэшировать** — только чтение из PostgreSQL |

**Следующая фаза:** можно параллельно закрывать хвосты фаз 5–8; формальный go к prod — после **11.12** + фазы 9–10.

**Связанные документы:**
- `documentation/04_operations/13_development_standards.md` §4.6 (кэш TanStack Query)
- `documentation/04_operations/09_security_standards.md`
- `documentation/04_operations/15_observability_minimum_v1.md`
- `documentation/03_integration/08_frontend_nextjs_architecture.md`

---

## Карта шагов

| ID | 👤 | Кратко |
|----|:--:|--------|
| [11.1](#111-adr-и-реестр-кэша) | | ADR + `cache-policy.ts` |
| [11.2](#112-quick-wins-frontend-кэш) | | staleTime, refresh в client |
| [11.3](#113-adr-сессия-bff-lite) | ✓ | Утвердить модель HttpOnly BFF |
| [11.4](#114-route-handlers-auth) | | Login / refresh / logout через Next |
| [11.5](#115-проверка-входа-и-сессии) | ✓ | Вы проверяете login/logout |
| [11.6](#116-http-cache-control-backend) | | FAQ, stats, filters — заголовки |
| [11.7](#117-ssr-главная-и-faq) | | Server prefetch + hydration |
| [11.8](#118-проверка-ssr-главнаяfaq) | ✓ | Вы проверяете скорость и баннер |
| [11.9](#119-ssr-каталог-волна-2) | | Каталог + PDP (после 11.7) |
| [11.10](#1110-redis-на-staging) | ✓ | Redis без кэша остатков |
| [11.11](#1111-индексы-бд-и-baseline) | | EXPLAIN + миграция индексов |
| [11.12](#1112-sign-off-архитектуры) | ✓ | Закрытие эпика |

---

## 11.1 ADR и реестр кэша

**Документы:** создать `documentation/02_architecture/ADR-010_data_cache_policy.md`

**Действия:**
1. Зафиксировать классы данных A–G (статика → транзакции) и TTL из стандартов §4.6.
2. Создать `site/frontend/src/lib/query/cache-policy.ts` — единые `staleTime` / `gcTime`.
3. Создать `site/frontend/src/lib/query/query-keys.ts` — фабрика ключей.
4. Подключить константы во всех `lib/*/queries.ts` и `api.ts`.

**Как это работает (простыми словами):**  
TanStack Query — «блокнот» в браузере: если данные свежие (`staleTime` не истёк), повторный запрос на сервер не летит. Сейчас в разных файлах разные цифры (каталог 30 с vs FAQ 10 мин) — получается хаос. Один файл-справочник = все экраны ведут себя одинаково.

**Проверки:**
- [ ] Нет «магических чисел» `staleTime` вне `cache-policy.ts`
- [ ] `npm run lint` и `npm run test` зелёные
- [ ] ADR-010 согласован с §4.6 `13_development_standards.md`

**Дальше:** → **11.2**

---

## 11.2 Quick wins (frontend кэш)

**Действия:**
1. Каталог list: `staleTime` 30 с → `CACHE.CATALOG_LIST` (5 мин).
2. Перенести auto-refresh из `authenticated-fetch.ts` в `lib/api/client.ts` (mutex single-flight).
3. Убрать fallback `FACET_PATHS` в `fetch-filter-options.ts` — один канонический URL из OpenAPI.
4. Debounce поиска каталога 300 ms + `AbortSignal`.

**Как это работает:**  
**Refresh:** access-токен живёт ~15–30 мин. Когда истёк, сервер отвечает 401. Клиент один раз тихо обновляет сессию по refresh и повторяет запрос — пользователь не видит «выкинуло на логин». **Mutex** — если 10 запросов одновременно получили 401, refresh выполняется один раз, не десять.

**Проверки:**
- [ ] Смена страницы каталога — `keepPreviousData`, без full-page loader
- [ ] Unit-тест mutex refresh (или integration mock)
- [ ] `npm run lint`

**Дальше:** → **11.3**

---

## 11.3 ADR: сессия BFF-lite 👤

**Документы:** создать `documentation/02_architecture/ADR-011_session_httpOnly_bff.md`

**Действия (агент):**
1. Описать схему:
   - `POST /api/auth/login` (Next Route Handler) → прокси FastAPI → `Set-Cookie: sva_at`, `sva_rt` (**HttpOnly**, `Secure` в prod, `SameSite=Lax/Strict`).
   - Access **не** в `localStorage`.
   - Middleware читает наличие сессии (cookie hint или валидный `sva_at`).
   - Client Components получают `me` через сервер или `/api/me`, не сырой JWT.
2. Таблица cookie: имя, path, max-age, flags.
3. План миграции: feature flag `SVA_AUTH_COOKIE_V2`, откат на localStorage только для dev emergency.

**Как это работает (простыми словами):**  
Представь пропуск в офис. **localStorage** — пропуск лежит на столе, любой гость может подсмотреть. **HttpOnly cookie** — пропуск в кармане охранника (браузера): сайт сам показывает охране, JavaScript прочитать не может. Next.js Route Handler — «охранная будка у входа»: принимает логин/пароль, звонит на FastAPI, получает токены и кладёт их в безопасные cookie.

**Проверки (агент):**
- [ ] ADR-011 написан, без TBD на критичных полях
- [ ] Согласовано с `09_security_standards.md` и cookie policy

**👤 Владелец:** прочитать ADR-011 и подтвердить схему (см. [`owner-verification-gates.md`](../owner-verification-gates.md#-113--модель-сессии-bff-lite)).

**Дальше:** → **11.4** (после 👤 «да» на 11.3)

---

## 11.4 Route Handlers auth

**Документы:** ADR-011; `site/frontend/src/app/api/auth/`

**Действия:**
1. `app/api/auth/login/route.ts` — proxy `POST /api/v1/auth/login`, cookies через `cookies().set()`.
2. `app/api/auth/refresh/route.ts` — читает `sva_rt`, прокси refresh, ротация cookies.
3. `app/api/auth/logout/route.ts` — прокси logout + clear cookies.
4. `app/api/me/route.ts` — JSON профиля для client (без JWT в ответе).
5. Обновить `login-form.tsx`, `logout.ts` — вызывать `/api/auth/*`, не FastAPI напрямую для токенов.
6. Удалить запись access/refresh в `localStorage` (оставить только consent и UI prefs).
7. `openapi-fetch` client: `credentials: 'include'`, Bearer из cookie на server-side fetch.

**Как это работает:**  
Браузер ходит на **свой** домен (`localhost:3000/api/auth/login`). Next.js на сервере ходит на FastAPI (`localhost:8000`). Cookie ставится на домен фронта — CORS и «укради токен из JS» решаются разом.

**Проверки:**
- [ ] `document.cookie` не содержит JWT (только consent при необходимости)
- [ ] DevTools → Application → Cookies: `HttpOnly` ✓ на `sva_at` / `sva_rt`
- [ ] Middleware gate `/cart`, `/profile` работает
- [ ] `resetSessionCaches()` на login/logout
- [ ] Backend pytest auth без регрессий

**Дальше:** → **11.5**

---

## 11.5 Проверка входа и сессии 👤

**Проверки (владелец):** см. [`owner-verification-gates.md`](../owner-verification-gates.md#-115--вход-и-сессия-httponly).

**Дальше:** → **11.6**

---

## 11.6 HTTP Cache-Control (backend)

**Документы:** ADR-010; OpenAPI (опционально описать headers в description)

**Действия:**
1. Middleware или dependency `cache_headers.py`:
   - `GET /api/v1/faq` → `public, max-age=3600, stale-while-revalidate=60`
   - `GET /api/v1/meta/company/stats` → `public, max-age=1800`
   - `GET /api/v1/catalog/filters` (facets) → `public, max-age=300`
2. Weak ETag + `304 Not Modified` для FAQ и stats.
3. **`GET /catalog` с остатками** → `private, no-store` или без cache (политика: stock never cached).
4. Contract/integration test: заголовки на FAQ.

**Как это работает:**  
Браузер и CDN — «умные копировальные аппараты». `Cache-Control: max-age=300` = «эту копию FAQ можно 5 минут не переспрашивать». `ETag` = «отпечаток страницы»: если не изменилась, сервер отвечает «304, бери старую копию» без тела ответа.

**Проверки:**
- [ ] `curl -I` FAQ содержит `Cache-Control` и `ETag`
- [ ] Повтор с `If-None-Match` → 304
- [ ] Catalog list **не** имеет `public` cache с долгим max-age
- [ ] pytest CACHE-01

**Дальше:** → **11.7**

---

## 11.7 SSR: главная и FAQ

**Документы:** `08_frontend_nextjs_architecture.md`; TanStack [SSR guide](https://tanstack.com/query/latest/docs/framework/react/guides/ssr)

**Действия:**
1. `lib/query/make-query-client.ts` — новый `QueryClient` на каждый server request.
2. `lib/home/server-prefetch.ts`, `lib/faq/server-prefetch.ts`.
3. `app/page.tsx` — async Server Component: `prefetch` company stats + FAQ preview → `dehydrate` → `HydrationBoundary`.
4. `app/(shop)/faq/page.tsx` — аналогично full FAQ list.
5. `default staleTime ≥ 60_000` в server `QueryClient` (избежать double fetch после hydration).
6. **Не** вызывать `cookies()` в root `layout.tsx` без нужды (иначе весь сайт станет dynamic).

**Как это работает (простыми словами):**  
Раньше: пустая страница → «загрузка…» → данные приехали.  
С SSR: сервер **до** отправки HTML уже сходил за FAQ и цифрами компании и вшил их в страницу. Пользователь сразу видит текст; React потом «оживляет» кнопки. `HydrationBoundary` — коробка, в которой лежат уже готовые данные для клиентского блокнота (TanStack Query).

**Проверки:**
- [ ] View Source / «Просмотр кода» — в HTML есть контент FAQ/stats (не только skeleton)
- [ ] Lighthouse: LCP главной улучшился vs baseline (зафиксировать в журнале шага)
- [ ] Cookie consent banner не мигает (если 5.13 в работе — consent cookie для SSR)
- [ ] `npm run build` OK

**Дальше:** → **11.8**

---

## 11.8 Проверка SSR (главная/FAQ) 👤

**Проверки (владелец):** см. [`owner-verification-gates.md`](../owner-verification-gates.md#-118--ssr-главная-и-faq).

**Дальше:** → **11.9**

---

## 11.9 SSR: каталог (волна 2)

**Предусловие:** шаг **11.8** закрыт 👤.

**Действия:**
1. `lib/catalog/server-prefetch.ts` — page 1 + facets для default filters.
2. `app/(shop)/catalog/page.tsx` — HydrationBoundary; `CatalogView` остаётся client.
3. `app/(shop)/catalog/[id]/page.tsx` — prefetch product + `generateMetadata`.
4. `revalidateTag('catalog')` Route Handler для webhook после sync 1С (service token).
5. Фильтры по-прежнему client + URL (не SSR на каждое изменение фильтра).

**Как это работает:**  
Первая страница каталога — как журнал в киоске: уже разложен на витрине. Листать фильтры и страницы — по-прежнему в браузере, без перезагрузки всей страницы.

**Проверки:**
- [ ] Guest `/catalog` — товары в HTML
- [ ] Смена фильтра — без full page reload
- [ ] E2E SSR-01 (Playwright)
- [ ] SEO: `generateMetadata` на PDP

**Дальше:** → **11.10**

---

## 11.10 Redis на staging 👤

**Документы:** ADR-010; `docker-compose` staging

**Действия:**
1. Redis в staging compose; env `REDIS_URL`.
2. `app/cache/redis.py` + decorator `@cached_read(ttl, key_prefix)`:
   - **Кэшировать:** `catalog:facets:{scope}`, `faq:all`, `company:stats`.
   - **Не кэшировать:** `stock_quantity`, catalog list rows с остатками, `/me`, orders.
3. Cache stampede: per-key lock `SET NX EX 10` на miss.
4. Purge: `DELETE sva:v1:catalog:facets:*` после успешного sync catalog (hook или manual script).
5. Header `X-Cache: HIT|MISS` для отладки.

**Как это работает (простыми словами):**  
Redis — быстрая полка у кассы. Спросили «сколько категорий в фильтре?» — ответ с полки (миллисекунды). Спросили «сколько роз осталось?» — **всегда идём в склад (PostgreSQL)**, полку для остатков не используем — иначе продадим воздух.

**Проверки (агент):**
- [ ] Redis HIT на facets при повторном запросе
- [ ] Catalog product `stock_quantity` не берётся из Redis
- [ ] После purge facets — новые данные
- [ ] Метрика hit ratio в `/metrics` (опционально)

**👤 Владелец:** см. [`owner-verification-gates.md`](../owner-verification-gates.md#-1110--redis-на-staging).

**Дальше:** → **11.11**

---

## 11.11 Индексы БД и baseline

**Документы:** `documentation/planning/catalog_query_baseline.md` (создать)

**Действия:**
1. `pg_stat_statements` + `EXPLAIN (ANALYZE, BUFFERS)` на hot paths catalog.
2. Alembic миграция:
   - `pg_trgm` + GIN на `products.name`
   - `product_stocks(link_id, updated_at DESC)`
   - `product_prices(link_id, updated_at DESC)`
3. Зафиксировать p95 до/после в baseline doc.
4. (Опционально) materialized view facet counts — отдельный подшаг, если p95 facets > 100 ms.

**Проверки:**
- [ ] Нет seq scan на `list_catalog` при типичных фильтрах (seed CI)
- [ ] pytest integration catalog green
- [ ] Baseline doc с датой и цифрами

**Дальше:** → **11.12**

---

## 11.12 Sign-off архитектуры 👤

**Действия (агент):**
1. Сводка: ADR-010, ADR-011, CHANGELOG в `13_development_standards.md` (AsIs).
2. Чеклист Definition of Done (ниже).
3. Прогон: `npm run lint && npm run test && npm run build`; backend `ruff` + `pytest`.

**Definition of Done (эпик 11):**
- [ ] Токены не в localStorage; HttpOnly cookies работают
- [ ] Единый `cache-policy.ts` и refresh в `client.ts`
- [ ] SSR главная + FAQ; каталог волна 2 (11.9) — готов или явно в backlog с датой
- [ ] HTTP Cache-Control на public reads; stock never cached
- [ ] Redis на staging для facets/FAQ/stats only
- [ ] Индексы БД + baseline doc
- [ ] Security headers в `next.config.ts`; rate limit на `/auth/login`
- [ ] 👤 все гейты 11.3, 11.5, 11.8, 11.10, 11.12 закрыты

**👤 Владелец:** см. [`owner-verification-gates.md`](../owner-verification-gates.md#-1112--sign-off-фазы-11).

---

**Готово когда:** PO sign-off на **11.12**; метрики LCP главной и p95 catalog зафиксированы в журнале PROGRESS.
