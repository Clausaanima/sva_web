# План закрытия оставшихся задач SVA Web

**Статус:** черновик для исполнения  
**Дата:** 2026-07-13  
**Контекст:** план рефакторинга [`sva_refactoring_plan.md`](sva_refactoring_plan.md) **завершён** (PR-1…PR-17). Этот документ — дорожная карта всего, что осталось до production-ready и интеграции с 1С.

**Источники истины:** [`development-plan/PROGRESS.md`](../../development-plan/PROGRESS.md) · [`phase-pre1c-gates.md`](../../development-plan/phases/phase-pre1c-gates.md) · [`web_production_roadmap.md`](web_production_roadmap.md) · [`30_day_execution_backlog.md`](30_day_execution_backlog.md)

---

## 1. Текущее состояние (сводка)

| Зона | Готово | Открыто |
|------|--------|---------|
| Рефакторинг (perf, DRY, слои) | PR-1…PR-17 ✅ | хвосты: deprecated `CatalogBuyBar`, замер CSS bundle |
| Фазы 0–5, 11, 13 (код) | большая часть `[x]` | 👤-гейты 4.3, 4.5, 5.11, 5.13, 13.10 |
| Pre-1C gate (фаза P) | часть в коде, не в PROGRESS | ~25 шагов `[ ]` |
| Бизнес-логика L02 (фаза 12) | 12.1 tech | 12.2–12.12 |
| EPF 1С (фаза 6) | каркас EPF, sync services | 6.1–6.6, сквозная интеграция |
| Тесты / staging / prod (7–10) | 7.2, 7.4, часть B01–B07 | 7.1, 7.3, 7.5, 8–10 |
| Epic E01 | backend + UI в работе | 3.9, 5.14 `[~]` + 👤 |

**Критический путь к фазе 6 (1С):**  
`синхронизация PROGRESS` → `P (UX + security)` → `P.20 👤` → `фаза 6` → `12.8–12.11` → `12.12 staging` → `фаза 10 prod`.

---

## 2. Уже сделано в коде — синхронизировать PROGRESS

Перед новой разработкой закрыть рассинхрон (1–2 ч, без 👤):

| Шаг | Доказательство в коде | Действие |
|-----|----------------------|----------|
| P.1 server-side цена | `orders_service.py` + `test_create_order_rejects_client_price_mismatch` | `[x]` в PROGRESS |
| P.9 resolve-links price | PR-2, enrich cart | `[x]` |
| P.31 transit auth | PR-3, `test_client_scope.py` | `[x]` |
| 12.7 RBAC | `admin_role`, `require_admin_role`, migration 0021 | `[x]` |
| P.22 fitting-room AI | фича удалена (`fitting_room.py` deleted) | пометить **N/A** в PROGRESS + убрать из P.20 чеклиста |

---

## 3. Волны исполнения

### Волна 0 — Администрирование плана (0.5 дн.)

| ID | Задача | Владелец | Done |
|----|--------|----------|------|
| W0.1 | Синхронизировать PROGRESS по таблице §2 | Агент / dev | PROGRESS обновлён |
| W0.2 | Зафиксировать P.22 = N/A в `phase-pre1c-gates.md` | Агент | шаг помечен cancelled |
| W0.3 | Обновить `sva_refactoring_plan.md`: секция «Дальше» → ссылка на этот документ | Агент | 1 абзац |

---

### Волна 1 — Pre-1C UX и заказы (блокер 1С) · ~8–12 дн.

**Цель:** закрыть P.2–P.19 (кроме уже сделанных). Параллельно закрывать дубли в фазе 12.

| Приоритет | Шаг | Задача | Оценка | Зависимости | Критерий Done |
|-----------|-----|--------|--------|-------------|---------------|
| P0 | P.2 + 12.3 | `manager_comment` на rejected + UX отклонённого заказа | 2 дн. | — | UI + API + pytest; 👤 на текст |
| P0 | P.3 | `is_canceled` на строках заказа | 1.5 дн. | P.2 | OpenAPI → backend → `order-lines-panel` |
| P0 | P.4 | Лимит предзаказа в UI (cap в cart/PDP) | 1.5 дн. | resolve-links есть | E2E transit в пределах max |
| P1 | P.5 | Refresh сессии на `/api/me` | 1 дн. | — | idle 20 мин admin OK |
| P1 | P.6 | Session hint vs access cookie | 1 дн. | P.5 | нет рассинхрона gate/cookie |
| P1 | P.7 | 401 `reason` на всех маршрутах | 1 дн. | — | единый mapping в BFF |
| P1 | P.8 | Ошибки enrich корзины | 0.5 дн. | P.9 ✅ | понятные русские ошибки |
| P1 | P.10 | Checkout: 0 контрагентов + race clientId | 1 дн. | 12.11 позже | edge cases покрыты тестами |
| P1 | P.11 | Русские сообщения ошибок заказа | 0.5 дн. | — | subcode → RU copy |
| P1 | P.12 | Поле `delivery_address` в checkout | 1 дн. | — | POST orders + UI |
| P1 | P.13 + P.14 | Admin guard + create-user errors | 1 дн. | 12.7 ✅ | не-staff 403; нет white screen |
| P1 | P.15 | Welcome preview через BFF | 1 дн. | — | same-origin only |
| P0 | P.16 + 12.2 | Предупреждение перед checkout (A1) | 1 дн. | 👤 12.1 текст | чекбокс блокирует submit |
| P1 | P.17 + 12.4 | Баннер изменений заказа (B3) | 2 дн. | P.3 | AppShell + order detail + 👤 |
| P1 | P.18 + 12.5 | Корзина гибрид local + server | 3 дн. | P.5 | GET/PUT `/cart`, merge на login |
| P2 | P.19 | UX polish batch | 1 дн. | P.16–P.18 | mobile checkout, empty states |
| P1 | 12.6 | Предупреждения об остатках в корзине | 1.5 дн. | P.18 | C2 из epic L02 |

**Порядок внутри волны:** P.2 → P.3 → P.4 ∥ P.5–P.15 → P.16–P.19 + 12.6.

---

### Волна 2 — Pre-1C Security · ~5–7 дн.

**Цель:** закрыть P.21, P.23–P.32. Блокер фазы 6 вместе с P.20.

| Приоритет | Шаг | Задача | Оценка | OWASP | Done |
|-----------|-----|--------|--------|-------|------|
| P0 | P.21 | Open redirect: `safeReturnPath`, блок `//` | 0.5 дн. | A01 | Vitest + login/welcome |
| P0 | P.23 | Prod secrets fail-fast | 0.5 дн. | A02 | не стартует с default JWT |
| P0 | P.24 | `/docs`, `/metrics` off в prod | 0.5 дн. | A05 | 404 на prod config |
| P1 | P.25 | Access-code HMAC + pepper | 1 дн. | A02 | migration + unit test |
| P1 | P.26 | Sanitize legal markdown | 0.5 дн. | A03 | `<script>` не рендерится |
| P1 | P.27 | CSP / HSTS hardening | 1 дн. | A05 | security-headers.ts + nginx |
| P1 | P.28 | BFF Origin check + proxy tighten | 1 дн. | A05 | reject cross-origin BFF |
| P1 | P.29 | Welcome: убрать code из URL | 0.5 дн. | — | POST body / session |
| P0 | P.30 | Security integration tests | 1.5 дн. | — | tamper, admin 403, redirect |
| P0 | P.32 | Sync API service auth design | 1 дн. | — | sync.py auth + doc |
| P1 | 12.9 | Rate limiting публичных API | 1 дн. | F1 | расширить за login |

**Параллельно с волной 1:** P.21, P.23–P.24 можно делать сразу (не зависят от UX).

---

### Волна 3 — Sign-off Pre-1C · ~1 дн. (+ 👤)

| ID | Шаг | Действие |
|----|-----|----------|
| W3.1 | P.20 👤 | Handoff по [`owner-verification-gates.md`](../../development-plan/owner-verification-gates.md#-p20--sign-off-pre-1c) |
| W3.2 | Security чеклист | 6 пунктов из [`pre1c_security_audit_2026-06-18.md`](pre1c_security_audit_2026-06-18.md) (без fitting-room) |
| W3.3 | 12.1 👤 | Formal sign-off epic L02 |

**Gate:** фаза 6 **не начинается** до `[x]` на P.1–P.19, P.21, P.23–P.32, P.20 👤.

---

### Волна 4 — EPF 1С и сквозная интеграция · ~10–15 дн.

| Приоритет | Шаг | Задача | Оценка | Done |
|-----------|-----|--------|--------|------|
| P0 | 6.1 | Сценарии и разбиение модулей EPF | 2 дн. | документ сценариев |
| P0 | 6.2 | Идемпотентность обработки | 2 дн. | повтор файла без дубля |
| P0 | 6.3 | Логи и request_id | 1 дн. | единый формат |
| P1 | 6.4 👤 | UX формы оператора | 1 дн. | handoff оператору |
| P0 | 6.5 👤 | Локальный чеклист EPF | 2 дн. | catalog + clients + orders + transit |
| P1 | 6.6 | Доп. реквизит упаковки (1С УНФ) | 1 дн. | форма номенклатуры |
| P0 | 12.8 | Ручной экспорт заказа в 1С (B1c этап 1) | 2 дн. | после 12.3 |
| P0 | 12.10 | Автоочередь outgoing + sync (B1c этап 2) | 3 дн. | после 6.5 |
| P0 | 12.11 👤 | Gate: контрагенты только из 1С | 2 дн. | блокер E01 на реальных клиентах |

**Артефакты:** `integration/1c/EPF_1C_SYNC.md`, fixtures, `validate-1c-*-export.py`.

---

### Волна 5 — Epic E01 + юридический блок · ~5–8 дн. (параллельно 4)

| Шаг | Задача | Статус | Done |
|-----|--------|--------|------|
| 3.9 + 5.14 | Epic E01: `/welcome` + `/admin` DoD | `[~]` | эпик закрыт 👤 |
| 5.11 👤 | Юридические тексты (юрист) | `[~]` | тексты утверждены |
| 5.12 | Legal-страницы и футер | `[x]` код | — |
| 5.13 👤 | Cookie-баннер на staging | `[~]` | нет мигания SSR |
| 4.3 👤 | Токены / globals.css | `[ ]` | визуальная приёмка |
| 4.5 👤 | Layout / навигация | `[ ]` | mobile + desktop |
| 13.10 👤 | Закрытие фазы CMS | `[ ]` | handoff CMS |

---

### Волна 6 — Тестирование и quality gates · ~5–7 дн.

Часть уже в [`30_day_execution_backlog.md`](30_day_execution_backlog.md) (B01–B07 ✅).

| Шаг | Задача | Оценка | Статус backlog |
|-----|--------|--------|----------------|
| 7.1 | Каталог тестовых данных (fixtures в git) | 1 дн. | открыто |
| 7.3 | Frontend unit/component (критичные stores) | 2 дн. | B06 ✅ частично |
| 7.5 | Regression REG nightly стабилен | 1 дн. | B07 ✅, довести CI |
| 8.2 👤 | Staging smoke протокол | 1 дн. | B04 `[~]` |
| 8.3 👤 | UAT по ролям | 2 дн. | открыто |
| 8.4 | Recovery-сценарии | 1 дн. | `[~]` |
| 9.2 | Security gates CI (pip-audit, npm audit) | 1 дн. | B08 |
| 9.3 | approve-prod + change record | 1 дн. | B09 |
| 9.4 | Dry-run релиза | 0.5 дн. | B10 |

---

### Волна 7 — Staging и Production · ~5–10 дн.

**Инфра:** [`20_production_infrastructure_decision.md`](../04_operations/20_production_infrastructure_decision.md) — Yandex Cloud.

| Шаг | Задача | Оценка | Блокер |
|-----|--------|--------|--------|
| 8.1 | Staging VPS (отложен `[!]`) | 2–3 дн. | DevOps |
| 12.12 👤 | Staging + pre-deploy чеклист L02 | 1 дн. | после 8.1 |
| 10.1 | Pre-prod checklist и rollback | 1 дн. | 12.12 |
| 10.2 👤 | Deploy + post-deploy smoke | 1 дн. | 9.3 |
| 10.3 | Гиперкар 24–72 ч | ongoing | 10.2 |

**Скрипты в репо:** `deploy/bootstrap-vm.sh`, `docker-compose.prod.yml`, `scripts/deploy-prod.ps1`.

---

### Волна 8 — Техдолг (после gate, не блокирует 1С)

| ID | Задача | Оценка | Примечание |
|----|--------|--------|------------|
| TD.1 | Split `admin.py` (users/clients/managers) | 2 дн. | по образцу admin_content |
| TD.2 | Рефактор `orders_service.py` | 2 дн. | выделить validation / pricing |
| TD.3 | Удалить deprecated `CatalogBuyBar` | 0.5 дн. | после поиска импортов |
| TD.4 | Prettier frontend | 0.5 дн. | из аудита стандартов |
| TD.5 | Документация: Orval → openapi-typescript | 0.5 дн. | docs only |

---

## 4. Календарный скелет (оптимистичный)

| Недели | Фокус | Волны | Выход |
|--------|-------|-------|-------|
| W1 | Синхронизация + security quick wins | W0, P.21, P.23–P.24, P.2–P.4 | PROGRESS актуален; tamper/redirect закрыты |
| W2 | Заказы UX + сессия | P.5–P.15, P.16 | checkout и admin стабильны |
| W3 | L02 корзина + polish | P.17–P.19, 12.5–12.6, P.25–P.32 | pre-1C UX готов |
| W4 | Sign-off + старт EPF | W3, 6.1–6.3 | P.20 👤; EPF сценарии |
| W5–W6 | Сквозная 1С | 6.4–6.6, 12.8, 12.10–12.11 | orders ↔ 1С roundtrip |
| W7 | E01 + staging prep | W5, 8.1, 12.12 | staging контур |
| W8 | CI/CD + UAT | W6, 8.2–8.3, 9.x | release candidate |
| W9+ | Production | W7, 10.x | prod deploy + hypercare |

**Оценка до prod:** ~9–11 недель при 1 FTE backend + 1 FTE frontend (частично параллельно).

---

## 5. Матрица зависимостей (упрощённо)

```mermaid
flowchart TD
  W0[W0: PROGRESS sync]
  PUX[P.2-P.19 UX]
  PSEC[P.21,P.23-P.32 Security]
  P20[P.20 sign-off]
  F6[Фаза 6 EPF]
  L02[12.8-12.11 1C orders]
  STG[12.12 Staging]
  CI[9.x CI/CD]
  PRD[10.x Production]

  W0 --> PUX
  W0 --> PSEC
  PUX --> P20
  PSEC --> P20
  P20 --> F6
  F6 --> L02
  L02 --> STG
  STG --> CI
  CI --> PRD
```

---

## 6. Quality gates (каждая волна)

```bash
# backend
cd site/backend && ruff check app && set SVA_SKIP_INTEGRATION=1&& pytest app/tests -q

# frontend
cd site/frontend && npm run lint && npm run test

# после site/**
cd C:\webSva && .\scripts\dev-restart.ps1

# e2e (перед закрытием волны 1 и 6)
cd site/frontend && npm run test:e2e
```

**👤-шаги:** закрывать только по [`AGENT-handoff-protocol.md`](../../development-plan/AGENT-handoff-protocol.md).

---

## 7. Рекомендуемый следующий спринт (2 недели)

Если нужен один конкретный «старт сейчас»:

1. **W0** — синхронизация PROGRESS (полдня).
2. **P.21 + P.23 + P.24** — security quick wins (1–2 дня).
3. **P.2 + P.3** — rejected order UX (2–3 дня).
4. **P.16 + 12.2** — checkout warning, согласовать текст с PO (1 день).
5. **P.30** — security integration tests (1–2 дня).
6. Подготовить **P.20 handoff** 👤.

---

## 8. Связанные документы

| Документ | Назначение |
|----------|------------|
| [`sva_refactoring_plan.md`](sva_refactoring_plan.md) | Завершённый рефакторинг |
| [`epic_l02_business_logic_decisions.md`](epic_l02_business_logic_decisions.md) | Решения PO по корзине/заказам |
| [`epic_e01_b2b_access_admin_and_first_login.md`](epic_e01_b2b_access_admin_and_first_login.md) | Welcome + admin |
| [`pre1c_ux_audit_2026-06-18.md`](pre1c_ux_audit_2026-06-18.md) | UX-аудит |
| [`pre1c_security_audit_2026-06-18.md`](pre1c_security_audit_2026-06-18.md) | Security-аудит |
| [`release_checklist.md`](../03_integration/release_checklist.md) | Go/no-go релиза |

---

## История

| Дата | Изменение |
|------|-----------|
| 2026-07-13 | Первая версия после закрытия sva_refactoring_plan |
