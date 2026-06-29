# Release checklist — SVA Web R1

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (§12, §15)
- `documentation/05_appendix/acceptance_checklist.md`
- `documentation/planning/web_production_roadmap.md` (этап 1, 4)
- `documentation/03_integration/contract_v1.md`
- `documentation/05_appendix/user_stories_full.md`

## SyncWithMaster

- Smoke и UAT покрывают Must-требования из `02_requirements_moscow.md`.
- Контракт v1: OpenAPI `1.0.0`, `contract_v1.md`, `status_transition_matrix.md`.

---

## 1. Release-blocking smoke

Выполняется на **staging** (фаза **8.2**), автоматизация — фазы **7.2**, **7.4**, **7.5**, CI — **9.1**.

| ID | Сценарий | Владелец | Как проверить | Dev-plan |
|----|----------|----------|---------------|----------|
| SMK-01 | Auth: login + refresh | QA | `POST /auth/login`, `POST /auth/refresh`; 401 на неверном пароле | 7.2, 8.2 |
| SMK-02 | Catalog list + product | QA | `GET /catalog`, `GET /catalog/{id}`; 404 на несуществующий id | 7.2, 8.2 |
| SMK-03 | Create order (regular) | QA | `POST /orders` с `delivery_date`, `delivery_slot`; статус `sent_to_manager` | 7.2, 8.2 |
| SMK-04 | Preorder flow | QA | `GET /catalog/transit` + `POST /orders` (`order_type=preorder`, status `preorder`) | 7.2, 8.2 |
| SMK-05 | Manager contact | QA | `GET /orders/{id}/manager-contact` после создания заказа | 7.2, 8.2 |
| SMK-06 | Status policy 409 | QA | `PATCH /status` downgrade после `sent_to_manager` → 409 `ONEC_AUTHORITATIVE_AFTER_SENT` | 7.2, 8.2 |
| SMK-07 | Sync ping | Integration | `POST /sync/ping` с валидным токеном | 6.5, 8.2 |
| SMK-08 | Catalog sync ingest | Integration | `POST /sync/catalog` (ping/full minimal fixture) | 7.2, 8.2 |
| SMK-09 | Order response ingest | Integration | `POST /sync/orders/response` с `changes[]` | 7.2, 8.2 |
| SMK-10 | EPF queue: outgoing → 1С | 1C / Integration | Файл в `outgoing/` → обработка → `processed/` + `incoming/response_*` | 6.5, 8.2 |
| SMK-11 | EPF error route | 1C / Integration | Битый JSON → `error/` + response `status=error` | 6.5, 8.4 |
| SMK-12 | Idempotency replay | Integration | Повтор того же `Idempotency-Key` / файла — без дубля документа | 6.2, 8.2 |
| SMK-13 | Frontend critical path | QA | Playwright: login → catalog → cart → checkout → orders | 7.4, 8.2 |
| SMK-14 | Health / version | DevOps | API health + frontend build на staging | 3.8, 8.1 |

**Критерий прохождения smoke:** все SMK-01…SMK-14 = **PASS** в двух последовательных прогонах (фаза 8.2).

---

## 2. UAT-минимум по ролям

Сессии на staging (фаза **8.3** 👤). Каждый кейс ссылается на user stories.

### 2.1 Buyer (оптовый клиент)

| UAT ID | User stories | Сценарий | Ожидаемый результат |
|--------|--------------|----------|---------------------|
| UAT-01 | US-1, US-2, US-3, US-4, UC-01 | Каталог → корзина → checkout regular | Заказ создан, слот доставки сохранён, ссылка на менеджера доступна |
| UAT-02 | US-5, UC-02 | Предзаказ «цветы в пути» | Заказ `preorder`, отображение в истории |
| UAT-03 | US-6, US-7 | История заказов + детали | Список, timeline статусов, уведомление при `changes[]` |

### 2.2 Manager (менеджер продаж / web)

| UAT ID | User stories | Сценарий | Ожидаемый результат |
|--------|--------------|----------|---------------------|
| UAT-04 | US-8, ST-MGR-01, UC-03 | Заказ из web в 1С | `ЗаказПокупателя` в УНФ, номер в ответе |
| UAT-05 | US-9, US-10, UC-05 | Ошибка в очереди | Оператор видит причину в логах EPF / `error/`, исправление и replay |

### 2.3 Operator (интеграция)

| UAT ID | User stories | Сценарий | Ожидаемый результат |
|--------|--------------|----------|---------------------|
| UAT-06 | US-11, ST-OPS-01 | Full sync | Пакет в `to_postgresql` или API, лог success |
| UAT-07 | US-12 | Delta sync | Цены/остатки обновлены на web |
| UAT-08 | US-13 | API ping | Успешный ping из формы EPF |
| UAT-09 | US-14 | Мониторинг `error/` | Рост очереди виден, runbook применим |

---

## 3. Go / No-Go (перед production)

Проверяется на этапе **8.4** (recovery) и повторно на **10.1–10.2**.

### Go (все обязательны)

| # | Критерий | Evidence |
|---|----------|----------|
| G-01 | Нет открытых **Critical/Major** в `api_contract_conflict_log.md` | Снимок таблицы conflict log |
| G-02 | Контракт v1 подписан (шаг **1.6** 👤) | `contract_v1.md` с датой и ролями |
| G-03 | Smoke SMK-01…14 — двойной зелёный прогон | Протокол 8.2 с датой/версией |
| G-04 | UAT-01…09 — нет **blocking** замечаний | Протокол 8.3 + PO sign-off |
| G-05 | Regression 7.5 зелёный на release branch | CI отчёт junit/allure |
| G-06 | Recovery-сценарии 8.4 пройдены | Протокол с временем восстановления |
| G-07 | Security gates 9.2 (secrets, SAST) | CI артефакты |
| G-08 | Rollback plan задокументирован | `phase-10-production.md` pre-prod |

### No-Go (любой пункт блокирует релиз)

| # | Условие |
|---|---------|
| NG-01 | Открытый Critical/Major в conflict log |
| NG-02 | Падение любого SMK-01…14 на staging |
| NG-03 | Blocking UAT без согласованного waiver от PO |
| NG-04 | Потеря заказов или несанкционированный downgrade статуса после `sent_to_manager` |
| NG-05 | Невозможность восстановить API/очередь по runbook за согласованный SLA |

---

## 4. Связь с development-plan

| Фаза | Шаг | Связь с этим документом |
|------|-----|-------------------------|
| 7 | 7.1 | Fixtures для SMK-03, SMK-04, SMK-11 |
| 7 | 7.2 | Автотесты SMK-01…09 |
| 7 | 7.4 | SMK-13 (Playwright) |
| 7 | 7.5 | Regression → G-05 |
| 8 | 8.1 | Подготовка стенда для smoke/UAT |
| 8 | 8.2 👤 | Прогон §1 SMK |
| 8 | 8.3 👤 | Прогон §2 UAT |
| 8 | 8.4 | Recovery + G-06 |
| 9 | 9.1–9.3 | CI блокирует merge при падении SMK/REG |
| 10 | 10.1–10.2 👤 | Go/No-Go перед и после prod |

---

## 5. Повторная сверка с 1С

При **SMK-10**, **SMK-11**, **UAT-04**, **UAT-05** (фазы **6.4–6.5**, **8.2–8.3**) — обязательная сверка фактической выгрузки/загрузки с `status_transition_matrix.md` и `contract_v1.md` §1 (напоминание PO 2026-05-15).

---

## AsIs

- Чеклист v1 создан в рамках шага 1.5 development-plan.

## ToBe

- Автогенерация trace matrix story → test ID в CI.
- Привязка каждого SMK к конкретному pytest/Playwright файлу.
