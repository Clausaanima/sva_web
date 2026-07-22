# План рефакторинга SVA Web

Статус: **завершён** · Старт: 2026-07-13  
Оркестратор (Cursor skill): `sva-refactoring-plan` (`~/.agents/skills/sva-refactoring-plan/`)

## Прогресс

| Фаза | PR | Статус | Примечание |
|------|-----|--------|------------|
| **0** | PR-1 Server price + pack qty + tests | ✅ done | price server-side, PACK_QUANTITY_INVALID, PRICE_MISMATCH |
| **0** | PR-2 resolve-links price + cart sync | ✅ done | OpenAPI, repo, enrich cart price/pack |
| **0** | PR-3 Transit auth alignment | ✅ done | scope=transit requires auth on list/filters/product/variants/meta |
| **0.5** | PR-4 RBAC 12.7 | ✅ done | admin_role column, require_admin_role, /me, nav hide |
| **1** | PR-5 useDebouncedValue + admin le=100 | ✅ done | hook + admin list limits |
| **1** | PR-6 Home hits dedup + search isolation | ✅ done | promo без дубля хитов; CatalogSearchInput |
| **2** | PR-7 Virtual grid + album unmount | ✅ done | @tanstack/react-virtual, album ±2 pages |
| **2** | PR-8 API sort (OpenAPI) | ✅ done | sort query param, URL sync |
| **2** | PR-9 CSS etalon route-scoped | ✅ done | catalog/transit/PDP layouts; карточки на главной |
| **3** | PR-10 CatalogService | ✅ done | router → service, unit tests |
| **3** | PR-11 Domain rules + company_meta | ✅ done | cms_product domain; CompanyMetaService |
| **3** | PR-12 1C sync services | ✅ done | Sync1cService, read_sync_upload, no cross-router |
| **4** | PR-13 UI primitives | ✅ done | QuantityBuyBar, CatalogProductStrip, admin primitives |
| **5** | PR-14 Split admin_content (FAQ, banners) | ✅ done | AdminFaqService, AdminBannerService |
| **5+** | PR-15 Split admin_content (categories, seasonality) | ✅ done | AdminCategoryService, AdminSeasonalityService |
| **5+** | PR-17 Split admin_content shell + composer | ✅ done | AdminCmsShellService; admin_content.py — только include_router |

**`admin_content` split завершён.** `AdminContentService` — алиас `AdminCmsShellService` (backward compat).

---

## Фаза 0 — Безопасность заказов (блокирует cart refactor)

### 0.1 Server-side цена
- **Причина:** `orders_service` доверяет `price_rub` с клиента.
- **Последствие:** подмена цены при `POST /orders`.
- **Исправление:** lookup из БД; 422 `PRICE_MISMATCH`.

### 0.2 Кратность упаковки
- **Причина:** API: `quantity > 0` без `% pack_quantity`.
- **Исправление:** валидация в `OrdersService.create_order`.

### 0.3 resolve-links + cart sync
- **Исправление:** OpenAPI → backend → `generate:api`.

### 0.4 Transit auth
- **Исправление:** единая политика для `/catalog/transit` и `?scope=transit`.

**Тесты-сторожа:** `test_client_scope.py`, новые `test_create_order_rejects_*`.

---

## Фаза 0.5 — RBAC 12.7
`admin_role`, `require_admin_role('full')`, `/me` отдаёт роль.

---

## Фаза 1 — Быстрые wins
`useDebouncedValue`, убрать дубль хитов, изоляция поиска, `LoadingState` admin, `Query(le=100)`.

---

## Фаза 2 — Perf каталога
TanStack Virtual, album unmount, server sort, etalon CSS в layout catalog/PDP.

---

## Фаза 3 — Backend слои
CatalogService, domain rules CMS, company_meta → repo, 1C sync services.

---

## Фаза 4 — DRY UI
QuantityBuyBar, CatalogProductStrip, admin primitives (после фазы 0).

---

## Фаза 5 — God modules
Split `admin_content` по поддоменам.

---

## Противоречия

| Конфликт | Решение |
|----------|---------|
| 200 items vs virtual | Virtual grid + server sort в list |
| Album vs unmount | Unmount вне окна ±2 страниц |
| CSS globals vs Next hoisting | Etalon в layout; замер bundle |
| memo vs virtual | Virtual важнее |
| Admin 500 vs perf | Pagination 50 + le=100 |

---

## Quality gates (каждый PR)

```bash
cd site/backend && ruff check app && set SVA_SKIP_INTEGRATION=1&& pytest app/tests -q
cd site/frontend && npm run lint && npm run test
cd C:\webSva && .\scripts\dev-restart.ps1  # после site/**
```

## Навыки по фазам

| Фаза | Навыки |
|------|--------|
| 0 | auditing-security, python-tdd-with-uv, writing-tests, api-smoke-testing |
| 0.5 | auditing-security, architecture-decision-records |
| 1–2 | vercel-react-best-practices, profiling-performance, verifying-in-browser |
| 3 | improve-codebase-architecture, reviewing-code |
| 4–5 | vercel-composition-patterns, tdd, best-of-n-solving |

---

## Дальше

План оставшихся задач (pre-1C, 1С, staging, prod): [`remaining_tasks_execution_plan.md`](remaining_tasks_execution_plan.md).
