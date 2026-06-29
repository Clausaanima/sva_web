# Фаза 3 — Backend (FastAPI)

**Цель фазы:** REST API по OpenAPI v1, готовый для frontend и EPF.

**Предусловия:** фазы 1–2 (контракты + БД с миграциями).

**Следующая фаза:** [Фаза 4 — Frontend foundation](phase-04-frontend-foundation.md)

---

## 3.1 Каркас

**Документы:**
- `documentation/03_integration/06_backend_architecture_fastapi.md`
- `documentation/05_appendix/openapi_sva_v1.yaml`

**Действия:**
1. Инициализируйте `site/backend/`: `app/main.py`, роутеры, `pyproject.toml` или `requirements.txt`.
2. Подключите PostgreSQL, health `GET /health`.
3. Swagger `/docs` отдаёт спецификацию, согласованную с yaml.

**Проверки:**
- [ ] `uvicorn` стартует локально
- [ ] Health 200
- [ ] Структура папок соответствует architecture doc

**Дальше:** → **3.2**

---

## 3.2 Auth

**Документы:**
- OpenAPI — paths `auth/*`
- `documentation/04_operations/09_security_standards.md`

**Действия:**
1. Login, refresh, logout; JWT access + refresh policy.
2. Middleware зависимостей `get_current_user`.
3. Связь user ↔ client(s) для scope заказа.

**Проверки:**
- [ ] Невалидный токен → 401
- [ ] Refresh продлевает сессию
- [ ] Неapproved user не создаёт заказ (403)

**Дальше:** → **3.3**

---

## 3.3 Catalog

**Документы:**
- OpenAPI — `catalog/*`
- `documentation/06_page_descriptions/01_site_pages_structure.md` (§2)

**Действия:**
1. Список товаров с пагинацией, фильтры: категория, цвет, цена, страна, теги, характеристики.
2. Деталь товара по id.
3. `stale` данные: индексы БД под частые фильтры.

**Проверки:**
- [ ] Фильтры комбинируются (AND)
- [ ] Пустой результат — 200 + `[]`
- [ ] Ответы соответствуют схемам OpenAPI (contract test)

**Дальше:** → **3.4**

---

## 3.4 Cart

**Документы:** OpenAPI — `cart/*`

**Действия:**
1. CRUD позиций корзины, пересчёт суммы.
2. Снимок цены при добавлении (если в контракте).

**Проверки:**
- [ ] Количество > 0
- [ ] Удаление последней позиции → пустая корзина
- [ ] Idempotency на повторное добавление (если задано)

**Дальше:** → **3.5**

---

## 3.5 Orders

**Документы:**
- OpenAPI — `orders/*`
- `documentation/03_integration/status_transition_matrix.md`
- master — delivery slot, manager_contact

**Действия:**
1. Create order: обязательны `delivery_date`, `delivery_slot`.
2. Submit → `sent_to_manager`; ссылки мессенджеров менеджера.
3. История статусов append-only.
4. `GET /orders/{id}/manager-contact` по контракту.

**Проверки:**
- [ ] Запрещённый переход статуса → 409 + business code
- [ ] OrderSyncResponse.changes отражает правки из 1С
- [ ] История неизменяема (нет UPDATE старых строк)

**Дальше:** → **3.6**

---

## 3.6 Transit

**Документы:** OpenAPI — transit/preorder; master § product_transit

**Действия:**
1. Endpoint каталога transit.
2. Preorder flow в заказе.

**Проверки:**
- [ ] Товар в transit помечен в ответе API
- [ ] Заказ preorder имеет корректный тип/флаг

**Дальше:** → **3.7**

---

## 3.7 Errors

**Документы:** OpenAPI — `ErrorResponse`; conflict log

**Действия:**
1. Единый exception handler: HTTP + `code` + `message` + `request_id`.
2. Логирование 5xx с correlation id.

**Проверки:**
- [ ] Все 4xx/5xx соответствуют схеме
- [ ] `request_id` в заголовке или теле

**Дальше:** → **3.8**

---

## 3.8 Smoke

**Документы:** `documentation/03_integration/release_checklist.md` (черновик smoke)

**Действия:**
1. Скрипт или pytest: login → catalog → cart → create order → list orders.
2. Задокументируйте команду в `site/backend/README.md`.

**Проверки:**
- [ ] Smoke зелёный на локальной БД с seed
- [ ] Время выполнения < 60 с

**Дальше:** → **3.9** (Epic E01) или [Фаза 4](phase-04-frontend-foundation.md) **4.1**

---

## 3.9 Epic E01 — B2B access (backend)

**Документы:** [`documentation/planning/epic_e01_b2b_access_admin_and_first_login.md`](../../documentation/planning/epic_e01_b2b_access_admin_and_first_login.md); `12_invite_first_login_ux.md`, `13_admin_panel_b2b_access_ux.md`

**Фазы эпика:** E1, E2, E3, E5 (и API для E7–E8).

**Действия:**
1. Миграции: `user_invites`, `password_set_at`, `is_staff`, `admin_audit_log`, шаблоны.
2. `POST /api/v1/access-code/preview`, `activate`; хеш кода, TTL 7 дней.
3. Login: отказ если пароль не задан; revoke sessions.
4. `POST /api/v1/admin/*` с `require_staff`.
5. CLI `generate_access_code.py` (запасной путь).
6. Pytest: T-E01-01…05.

**Проверки:**
- [ ] Epic E01 §DoD (backend-часть)
- [ ] OpenAPI обновлён

**Готово когда:** E5 закрыта; frontend E4/E6–E8 — в шаге **5.14**.

**Дальше:** → [5.14](phase-05-frontend-pages.md#514-epic-e01--welcome--admin) (frontend того же эпика)

---

**Готово когда (фаза 3 baseline):** backend готов для фазы 4 (без учёта 3.9 — опциональный эпик после MVP baseline).
