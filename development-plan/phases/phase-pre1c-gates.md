# Фаза P — Pre-1C gate (обязательно до фазы 6)

**Цель:** закрыть пользовательские и контрактные дыры в web-контуре **до** интеграции с 1С.

**Аудиты:** UX — [`pre1c_ux_audit_2026-06-18.md`](../../documentation/planning/pre1c_ux_audit_2026-06-18.md) · Security — [`pre1c_security_audit_2026-06-18.md`](../../documentation/planning/pre1c_security_audit_2026-06-18.md)

**Связь:** epic L02 шаги **12.2–12.6** частично дублируют P.16–P.18 — закрывать вместе, не дважды.

**Блокер фазы 6:** пока **P.1–P.15** не `[x]` — **не начинать** [`phase-06-epf-1c.md`](phase-06-epf-1c.md) §6.1.

---

## P.1 Server-side цены при создании заказа (B1)

**Severity:** blocker

**Действия:**
1. В `OrdersService.create_order` для каждого `link_id` получить актуальную цену из catalog/transit repo.
2. Сравнить с `item.price_rub` (допуск 0.01 ₽ или строгое равенство).
3. Subcode `PRICE_MISMATCH`; пересчитать total на сервере.
4. pytest: tampered price → 422.

**Проверки:**
- [ ] Нельзя создать заказ с ценой ниже/выше каталога
- [ ] OpenAPI error example обновлён при необходимости

**Дальше:** → **P.2**

---

## P.2 `manager_comment` и отклонённый заказ (B2)

**Severity:** blocker · связь **12.3**

**Действия:**
1. OpenAPI `OrderOut.manager_comment` → backend `OrderOut` + repo (из `status_history.details_json` или колонки).
2. UI: блок на `rejected` + `OrderChangesPanel` получает comment.
3. CTA «Связаться с менеджером».

**Проверки:**
- [ ] Seed/demo rejected с comment отображается по-русски
- [ ] `npm run generate:api` синхронизирован

**Дальше:** → **P.3**

---

## P.3 `is_canceled` на строках заказа (B3)

**Severity:** blocker

**Действия:**
1. Contract-first: поле в OpenAPI `OrderLine` → backend → frontend `order-lines-panel`.
2. Подготовка к sync: маппинг из `changes[]` type `item_canceled`.

**Проверки:**
- [ ] UI зачёркивает/скрывает отменённую позицию
- [ ] Unit test маппинга changes → lines

**Дальше:** → **P.4**

---

## P.4 Лимит предзаказа в UI (B4)

**Severity:** blocker

**Действия:**
1. `resolve-links` / variants: отдавать `max_preorder_quantity`, `price_rub`.
2. `packing.ts` / cart: cap quantity для transit/preorder.
3. PDP + product-card: показ «макс. N стеблей».

**Проверки:**
- [ ] Нельзя добавить в корзину больше max без ошибки на checkout
- [ ] E2E transit preorder в пределах лимита

**Дальше:** → **P.5**

---

## P.5 Refresh сессии на `/api/me` (M1)

**Severity:** major

**Действия:**
1. Route Handler `/api/me`: при upstream 401 + refresh cookie → refresh → retry.
2. Или `fetchMeProfile` через общий `authFetch` с refresh.

**Проверки:**
- [ ] Admin остаётся доступен после 20 мин idle (smoke)
- [ ] Vitest/session-refresh тест расширен

**Дальше:** → **P.6**

---

## P.6 Согласование session hint и access cookie (M2)

**Severity:** major

**Действия:**
1. Документировать поведение в ADR note или `08_frontend_nextjs_architecture.md`.
2. Минимум: при protected route без валидного access — не полагаться только на `sva_session=1`; redirect на login/auth-required после failed `/api/me`.

**Проверки:**
- [ ] Сценарий: access истёк, hint есть → пользователь видит auth-required, не пустой каталог с 401

**Дальше:** → **P.7**

---

## P.7 Единый mapping `reason` при 401 (M3)

**Severity:** major

**Действия:**
1. В `client.ts` onResponse 401 — те же `reason`, что в `middleware.ts` (checkout, orders, profile).

**Проверки:**
- [ ] `/auth-required?reason=checkout` при истечении сессии на checkout

**Дальше:** → **P.8**

---

## P.8 Ошибки обогащения корзины (M4) · связь **12.6**

**Severity:** major

**Действия:**
1. `fetchResolvedCartLines`: не глотать ошибки; toast или inline alert в `cart-view`.
2. При частичном ответе — обновить только известные строки.

**Проверки:**
- [ ] Offline/API down — пользователь видит сообщение, не «тихую» корзину

**Дальше:** → **P.9**

---

## P.9 Расширить `resolve-links` (M5)

**Severity:** major

**Действия:**
1. OpenAPI + backend: `price_rub`, `max_preorder_quantity`, `stock_quantity` в `ResolvedCartLineOut`.
2. Cart enrich обновляет цену и лимиты.

**Проверки:**
- [ ] Цена в корзине обновляется после изменения в каталоге

**Дальше:** → **P.10**

---

## P.10 Checkout: ноль контрагентов + race clientId (M6, M12)

**Severity:** major

**Действия:**
1. `clients.length === 0` → EmptyState, submit disabled, текст «обратитесь к менеджеру».
2. Submit disabled пока `!clientId`; sync init при одном клиенте.

**Проверки:**
- [ ] Нет submit с пустым client_id
- [ ] `MANAGER_NOT_FOUND` / `CLIENT_SCOPE_DENIED` — русский текст (**P.11**)

**Дальше:** → **P.11**

---

## P.11 Русские сообщения ошибок заказа (M7)

**Severity:** major

**Действия:**
1. Map subcodes в `orderErrorMessage` или backend `recovery_hint`:
   `STOCK_QUANTITY_EXCEEDED`, `PREORDER_QUANTITY_EXCEEDED`, `MIXED_ORDER_TYPES_NOT_ALLOWED`, `MANAGER_NOT_FOUND`, `CLIENT_SCOPE_DENIED`, `LINK_NOT_FOUND`, `PRICE_MISMATCH`.

**Проверки:**
- [ ] Vitest на каждый subcode
- [ ] Нет сырого English в UI

**Дальше:** → **P.12**

---

## P.12 Отдельное поле `delivery_address` (M8)

**Severity:** major

**Действия:**
1. Alembic: `orders.delivery_address` (или парсинг legacy из comment).
2. `CreateOrderRequest` — comment только пользовательский текст.
3. UI order detail: адрес отдельным блоком.

**Проверки:**
- [ ] Новый заказ: адрес не в «Ваш комментарий»
- [ ] Экспорт 1С (12.8) включает адрес явно

**Дальше:** → **P.13**

---

## P.13 Admin: усиление guard (M9)

**Severity:** major

**Действия:**
1. Оценить server-side check в middleware для `/admin` (optional lightweight).
2. Минимум: быстрый fail в layout server component с redirect.

**Проверки:**
- [ ] Не-staff не видит данные admin до гидрации (или <1s flash принят и задокументирован)

**Дальше:** → **P.14**

---

## P.14 Admin create-user: обработка ошибок поиска (M10)

**Severity:** major

**Действия:**
1. try/catch в `CreateUserView.search()` как в `UserClientsPanel`.

**Проверки:**
- [ ] Симуляция 500 → сообщение, не white screen

**Дальше:** → **P.15**

---

## P.15 Welcome: preview кода через BFF (M11)

**Severity:** major

**Действия:**
1. Route Handler `/api/auth/access-code/preview` (same-origin).
2. `access-code-api.ts` — только BFF, не `getApiBaseUrl()` напрямую.

**Проверки:**
- [ ] Preview работает при split frontend/backend на staging

**Дальше:** → **P.16–P.18** (L02 UX)

---

## P.16 Предупреждение перед checkout (L02 / A1)

**Документ:** epic L02 · шаг **12.2**

**Действия:** Alert + чекбокс «Я понимаю»; submit disabled без галочки.

**Проверки:**
- [ ] Текст PO утверждён на 👤 12.1/12.2

**Дальше:** → **P.17**

---

## P.17 Баннер изменений заказа (L02 / B3)

**Документ:** epic L02 · шаг **12.4** 👤

**Действия:** AppShell баннер + пояснение на странице заказа + шаблон менеджеру.

**Дальше:** → **P.18**

---

## P.18 Корзина гибрид local + server (L02 / C1c)

**Документ:** epic L02 · шаг **12.5**

**Действия:** `GET/PUT /api/v1/cart`, merge при login.

**Дальше:** → **P.19**

---

## P.19 UX polish (minor batch)

**Документ:** pre1c audit §Minor

**Действия (минимальный diff, по приоритету):**
1. `pb-36` на checkout для bottom-nav.
2. Empty state при фильтре заказов без результатов.
3. Order detail error + retry.
4. Success checkout: показать `order.id`.
5. Welcome redirect `from` param.
6. Transit в nav (опционально).

**Проверки:**
- [ ] Mobile checkout submit виден
- [ ] Нет регрессии e2e smoke

**Дальше:** → **P.21** (security)

---

## P.21 Open redirect: блок `//` в `from` (SEC-H1)

**Severity:** high · **OWASP:** A01

**Действия:**
1. `safeReturnPath(from)`: reject `//`, `\`, внешние URL.
2. Применить в login, auth-required, welcome redirect.
3. Vitest: `//evil.com` → fallback `/catalog`.

**Проверки:**
- [ ] `from=/admin` OK; `from=//x` → safe default

**Дальше:** → **P.22**

---

## P.22 Fitting-room AI: auth + BFF + SSRF (SEC-H3)

**Severity:** high · **OWASP:** A01, A10

**Действия:**
1. BFF routes `/api/fitting-room/ai/*` (proxy + session).
2. Backend: `require_approved_user` на harmony/visualize; rate limit.
3. `image_url`: allowlist (catalog media / https same-origin); block private IPs.
4. Cap base64/prompt size.

**Проверки:**
- [ ] Гость не вызывает visualize
- [ ] `image_url=http://169.254.169.254` → 422

**Дальше:** → **P.23**

---

## P.23 Prod secrets fail-fast (SEC-H5)

**Severity:** high · **OWASP:** A02

**Действия:**
1. `get_settings()`: если `environment=production` и JWT/API password = default → `RuntimeError`.
2. `GIGACHAT_VERIFY_SSL=true` в prod profile.
3. Документировать в `.env.example` и **9.2** CI.

**Проверки:**
- [ ] App не стартует с `change-me-dev-only` в prod mode

**Дальше:** → **P.24**

---

## P.24 Отключить `/docs` и `/metrics` в prod (SEC-M1)

**Severity:** medium · **OWASP:** A05

**Действия:**
1. `docs_url=None`, `redoc_url=None`, `openapi_url=None` когда `environment=production`.
2. `/metrics` — network ACL или auth на staging/prod.

**Проверки:**
- [ ] `GET /docs` → 404 на prod config

**Дальше:** → **P.25**

---

## P.25 Access-code hash: HMAC + pepper (SEC-M2)

**Severity:** medium · **OWASP:** A02

**Действия:**
1. `ACCESS_CODE_PEPPER` в env; `HMAC-SHA256` вместо plain SHA-256.
2. Миграция: dual-verify старых hash или reissue codes (dev only).

**Проверки:**
- [ ] Unit test hash verify

**Дальше:** → **P.26**

---

## P.26 Sanitize legal markdown HTML (SEC-M3)

**Severity:** medium · **OWASP:** A03

**Действия:**
1. `isomorphic-dompurify` или server sanitize в `load-document.ts`.
2. Allowlist `href`: `https:`, `mailto:`, relative.

**Проверки:**
- [ ] `<script>` в markdown не рендерится

**Дальше:** → **P.27**

---

## P.27 CSP / HSTS hardening (SEC-M4)

**Severity:** medium · **OWASP:** A05

**Действия:**
1. `object-src 'none'`; explicit `frame-src` для Яндекс.Форм.
2. Roadmap: nonce для `ThemeScript` (убрать `unsafe-inline` в prod).
3. HSTS на reverse proxy (документ в pre-deploy checklist).

**Проверки:**
- [ ] CSP не ломает `/register` iframe

**Дальше:** → **P.28**

---

## P.28 BFF: Origin check + proxy tighten (SEC-M5)

**Severity:** medium · **OWASP:** A01

**Действия:**
1. POST/PUT/PATCH/DELETE на `/api/auth/*` и `/api/backend/*`: validate `Origin`/`Referer`.
2. Опционально: deny-list чувствительных paths через generic proxy.

**Проверки:**
- [ ] Cross-origin POST без Origin → 403

**Дальше:** → **P.29**

---

## P.29 Welcome: убрать `code` из URL (SEC-M6)

**Severity:** medium · **OWASP:** A02

**Действия:**
1. После read `?code=` → `history.replaceState` без query.
2. Не логировать code в analytics.

**Проверки:**
- [ ] URL чистый после загрузки welcome

**Дальше:** → **P.30**

---

## P.30 Security integration tests (SEC-M9)

**Severity:** medium · **OWASP:** A01

**Действия:**
1. pytest: price tamper → 422 `PRICE_MISMATCH`.
2. pytest: demo user → `GET /admin/users` → 403.
3. pytest: user A → order user B → 404/403 (SEC-03).

**Проверки:**
- [ ] CI green

**Дальше:** → **P.31**

---

## P.31 Каталог: auth model 👤 (SEC-H6)

**Severity:** high (если B2B-only)

**Действия:**
1. PO решение: каталог публичный или только approved user.
2. Если B2B: `Depends(require_approved_user)` на price endpoints; OpenAPI `security`.
3. Если public: задокументировать в master + conflict log.

**Проверки:**
- [ ] 👤 PO sign-off на модель доступа

**Дальше:** → **P.32**

---

## P.32 Sync API: service auth design (SEC-M8)

**Severity:** medium (design gate)

**Документ:** `contract_v1.md`, `09_security_standards.md`

**Действия:**
1. ADR/note: sync `/api/v1/sync/*` — **не** user JWT; service token / mTLS / HMAC.
2. RBAC `IntegrationOperator`; audit + idempotency.

**Проверки:**
- [ ] Design reviewed до реализации **12.10**

**Дальше:** → **P.20**

---

## P.20 Sign-off pre-1C 👤

**Документы:** `pre1c_ux_audit_2026-06-18.md`; `pre1c_security_audit_2026-06-18.md`

**Действия:**
1. PO + QA: UX сценарии 1–13 + security чеклист (7 пунктов в security audit).
2. pytest + `npm run test` + smoke e2e green.
3. Подтверждение: «можно начинать фазу 6».

**Проверки:**
- [ ] P.1–P.19 и **P.21–P.32** закрыты (кроме 👤 P.31)
- [ ] Нет open critical/high в обоих аудитах
- [ ] 👤 PO: «да, начинаем 1С»

**Готово когда:** gate снят; разрешён старт **6.1**.

**Дальше:** → [Фаза 6](phase-06-epf-1c.md)
