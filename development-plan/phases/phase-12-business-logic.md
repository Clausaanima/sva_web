# Фаза 12 — Бизнес-логика v2 (решения PO)

**Цель фазы:** внедрить продуктовые решения PO от 2026-06-18 в код и процессы.

**Эпик:** [`documentation/planning/epic_l02_business_logic_decisions.md`](../../documentation/planning/epic_l02_business_logic_decisions.md)

**Предусловия:** фазы 3–5 (MVP web), фаза 11 (архитектура). Юридика — параллельно (5.11, блокер prod).

**Можно начинать параллельно** с закрытием E01 на seed-данных; реальные клиенты — после **12.11**.

> **Фаза P (pre-1C):** шаги **P.16–P.18** дублируют **12.2, 12.4, 12.5** — закрывать один раз в рамках [`phase-pre1c-gates.md`](phase-pre1c-gates.md). **Фаза 6** заблокирована до **P.20** 👤.

---

## 12.1 Sign-off решений PO 👤

**Документы:** `epic_l02_business_logic_decisions.md` §1

**Действия:**
1. PO подтверждает таблицу решений A1–G1.
2. Зафиксировать открытый вопрос D1 vs E01 (эпик §3).
3. Утвердить черновик текста предупреждения checkout.

**Проверки:**
- [ ] Все строки таблицы решений согласованы
- [ ] «Вне scope» принято
- [ ] Дата sign-off в журнале PROGRESS

**Дальше:** → **12.2** … **12.9** (параллельно после 12.1)

---

## 12.2 Предупреждение перед checkout (A1)

**Документы:** `epic_l02` A1; `06_page_descriptions/05_cart_and_checkout_ux.md`

**Действия:**
1. На экране checkout — `Alert` с текстом PO (эпик §1).
2. Чекбокс «Я понимаю»; кнопка «Оформить» disabled без галочки.
3. `data-testid`: `checkout-irreversible-warning`, `checkout-confirm-checkbox`, `checkout-submit`.
4. Unit/component test: без чекбокса submit недоступен.

**Проверки:**
- [ ] Текст на русском, без англ. заголовков
- [ ] Mobile: блок не перекрывает bottom-nav
- [ ] После оформления отмены с сайта по-прежнему нет (политика v1)

**Дальше:** → можно параллельно с 12.3–12.7

---

## 12.3 UX отклонённого заказа (B2)

**Документы:** `epic_l02` B2; `status_transition_matrix.md` §3.3

**Действия:**
1. На `/orders/[id]`: при `status === rejected` — блок с `manager_comment` (если есть).
2. CTA «Связаться с менеджером» — `manager_contact` (мессенджер/телефон).
3. Пустая причина — fallback «Уточните у менеджера».

**Проверки:**
- [ ] Seed/demo заказ `rejected` отображает причину
- [ ] `data-testid="order-rejected-reason"`, `order-contact-manager`

**Дальше:** → **12.8** (экспорт опирается на стабильный order detail)

---

## 12.4 Изменения заказа: баннер + тексты (B3) 👤

**Документы:** `epic_l02` B3; `OrderChangesPanel` (as-is)

**Действия:**
1. **Баннер** в AppShell: если у пользователя есть заказы с непросмотренными `changes[]` — ссылка на заказ.
2. **Страница заказа:** поясняющий абзац над панелью изменений («Менеджер скорректировал состав…»).
3. **Admin:** шаблон сообщения клиенту при изменениях (copy button), переменные: номер, список изменений.
4. Локальная отметка «просмотрено» (localStorage или поле `changes_ack_at` — по минимальному diff).

**Проверки:**
- [ ] Demo-заказ с `changes[]` — баннер + детали
- [ ] Шаблон копируется без plaintext секретов
- [ ] 👤 PO: текст понятен нетехническому клиенту

**Дальше:** → **12.12** (в составе UAT)

---

## 12.5 Корзина гибрид: localStorage + server (C1c)

**Документы:** `epic_l02` C1; OpenAPI (новые пути cart)

**Действия:**
1. **Contract-first:** `GET/PUT /api/v1/cart` в OpenAPI → backend → `npm run generate:api`.
2. Alembic: `cart_lines` (user_id, link_id, quantity, is_preorder, updated_at).
3. Backend: CRUD корзины с RLS по user_id.
4. Frontend: при login — `mergeCart(local, server)` (правило: **больший quantity по link_id** или **server wins по updated_at** — задокументировать в ADR/note).
5. После успешного checkout — `clear` local + server cart.

**Проверки:**
- [ ] Добавил на телефоне → login на ПК — позиции видны
- [ ] Logout не ломает local cart гостя
- [ ] pytest cart API; Vitest merge logic

**Дальше:** → **12.6**

---

## 12.6 Предупреждения об остатках в корзине (C2)

**Документы:** `epic_l02` C2; ADR-010 (остатки не кэшировать на backend)

**Действия:**
1. Расширить `enrichLinesFromApi`: для не-preorder строк — badge «В наличии: N».
2. Если `quantity > stockQuantity` — warning + подсветка строки.
3. Checkout submit остаётся с серверной проверкой (as-is).

**Проверки:**
- [ ] Строка с превышением остатка визуально заметна
- [ ] `data-testid="cart-line-stock-warning"`

**Дальше:** → UAT корзины

---

## 12.7 Admin RBAC: codes_only vs full (D3)

**Документы:** `epic_l02` D3; `13_admin_panel_b2b_access_ux.md`

**Действия:**
1. Alembic: `users.admin_role` — `NULL` | `codes_only` | `full` (staff с `is_staff=true`).
2. Backend: `require_admin_role('full')` на опасных эндпоинтах; `codes_only` — users list, issue code, templates read.
3. Frontend `/admin`: скрыть разделы по роли; redirect с понятным 403.
4. Seed: demo staff `full`, тестовый `codes_only`.

**Проверки:**
- [ ] `codes_only` не может удалять users / менять чужие роли
- [ ] pytest 403 на запрещённых admin paths

**Дальше:** → E01 polish (5.14)

---

## 12.8 Ручной экспорт заказа в 1С (B1c этап 1)

**Документы:** `contract_v1.md` §1 (формат outgoing); `epic_l02` B1

**Предусловия:** **12.3** (стабильный order detail).

**Действия:**
1. `GET /api/v1/admin/orders/{id}/export-1c` — JSON по контракту outgoing (staff `full`).
2. UI: кнопка «Скачать для 1С» на карточке заказа в admin (или staff orders view).
3. Включить `request_id`, `delivery_date`, `delivery_slot`, items, client external_id.

**Проверки:**
- [ ] JSON валидируется по схеме из contract_v1
- [ ] Заказ `sent_to_manager` и `preorder` экспортируются
- [ ] pytest snapshot или jsonschema test

**Дальше:** → **12.10** (после фазы 6)

---

## 12.9 Rate limiting публичных API (F1)

**Документы:** `epic_l02` F1; `09_security_standards.md`

**Действия:**
1. Middleware / dependency: лимиты по IP (+ user_id если авторизован) на `/api/v1/*`.
2. Исключения: `/health`, `/docs` (опционально).
3. Redis store на staging/prod; in-process fallback на dev (как login limiter).
4. Ответ `429` + `Retry-After`; тесты.

**Проверки:**
- [ ] Login, access-code activate, orders create — под лимитом
- [ ] `test_rate_limit.py` расширен
- [ ] Документировать лимиты в `09_security_standards.md`

**Дальше:** → **12.12**

---

## 12.10 Автоочередь outgoing + sync response (B1c этап 2)

**Документы:** `contract_v1.md`; OpenAPI `/sync/orders/response`; фаза 6

**Предусловия:** **фаза 6** (EPF читает `outgoing/`), **12.8** (ручной JSON как эталон).

**Действия:**
1. Сервис записи `outgoing/order_{id}.json` при переходе в `sent_to_manager` / `preorder`.
2. Реализовать `POST /api/v1/sync/orders/response` + обновление статуса и `changes[]`.
3. Идемпотентность по `order_id` + `request_id`.
4. Интеграционный тест с fixture JSON.

**Проверки:**
- [ ] Повторный response не дублирует history
- [ ] Конфликт downgrade → 409 `ONEC_AUTHORITATIVE_AFTER_SENT`
- [ ] Сквозняк с EPF (👤 6.5)

**Дальше:** → **12.11**, **12.12**

---

## 12.11 Gate: контрагенты только из 1С (D1d)

**Документы:** `epic_l02` D1, §3; фаза 6; E01

**Предусловия:** catalog/client sync из 1С (`to_postgresql/` или API).

**Действия:**
1. Документировать runbook: «новый B2B-клиент» = sync контрагента → привязка в `/admin` → код.
2. В `/admin` при пустом поиске клиентов — подсказка «сначала синхронизация 1С».
3. Не реализовывать CRUD контрагента на web (вне scope).

**Проверки:**
- [ ] После sync в БД есть `clients` с `external_id_1c`
- [ ] E01 happy path на **реальном** контрагенте из 1С
- [ ] 👤 E01 (3.9 + 5.14) на staging с реальным контрагентом

**Дальше:** → **12.12**

---

## 12.12 Staging VPS + pre-deploy чеклист SVA (G1) 👤

**Документы:** `phase-08-staging-uat.md`; `release_checklist.md`; `epic_l02` G1; **`documentation/04_operations/20_production_infrastructure_decision.md`**

**Предусловия:** **12.2–12.9** на dev; **12.10–12.11** перед prod-релизом.

**Зафиксированная схема (не Supabase):** App VPS + Managed PostgreSQL + Object Storage/CDN — см. документ **20** §1–4.

**Действия:**
1. Поднять staging на Yandex Cloud по документу **20** §4 (App VPS + managed PG + CDN; топология как prod).
2. Создать `documentation/04_operations/19_pre_deploy_checklist_sva.md` — чеклист под **фактический стек SVA** (PostgreSQL managed, FastAPI, Next, Redis, Object Storage), не Supabase.
3. Прогнать smoke + критичные сценарии L02 на staging.
4. Сверить с `release_checklist.md` gate G-01 и чеклистом **INF-*** из документа **20**.

**Проверки:**
- [ ] `staging_smoke_api` green на VPS
- [ ] HTTPS, cookies, Redis — как prod
- [ ] PostgreSQL без публичного IP; App VPS с HTTPS
- [ ] 👤 PO: чеклист pre-deploy подписан
- [ ] Нет open Critical/Major в conflict log

**Готово когда:** эпик L02 §DoD выполнен; можно переходить к **фазе 10** (production).

**Дальше:** → [Фаза 10](phase-10-production.md)
