# 16. Матрица регрессии REG-001…REG-010 (B07)

## SourceOfTruth

- `documentation/03_integration/release_checklist.md`
- `documentation/planning/30_day_execution_backlog.md` (B07)
- `.github/workflows/regression-nightly.yml`

## Матрица

| ID | User story (кратко) | Автопроверка | Ручной fallback |
|----|---------------------|--------------|-----------------|
| REG-001 | Гость видит складской каталог | `test_catalog.py` (scope in_stock) | SMK-02 |
| REG-002 | Авторизованный видит «В пути» | `test_transit.py` | SMK-02 transit |
| REG-003 | Поиск каталога (ё/е, синонимы) | `test_catalog_search.py` | e2e catalog search |
| REG-004 | Корзина split in_stock / transit | Vitest `split.test.ts` | SMK-13 smoke |
| REG-005 | Checkout складской заказ | `smoke-critical-path.spec.ts` | SMK-03 |
| REG-006 | Предзаказ transit | `test_preorder_*` + `smoke-preorder-transit.spec.ts` | SMK-03 preorder |
| REG-007 | Матрица статусов заказа | `test_order_status_policy.py` | — |
| REG-008 | API статусы draft/cancel/terminal | `test_order_status_api.py` | SMK-06 |
| REG-009 | Идемпотентность POST /orders | integration order tests | SMK-12 |
| REG-010 | UX recovery (retry без reload) | Vitest `query-recovery.test.ts` | визуально каталог/checkout/orders |

## Nightly

Workflow `regression-nightly.yml` (cron 02:00 UTC): backend pytest (unit+integration markers), frontend `npm run test`, Playwright smoke (если сервисы подняты в job — иначе только unit).

## Прогон вручную (релиз)

```bash
cd site/backend && pytest app/tests -q --ignore=app/tests/integration
cd site/frontend && npm run test
cd site/frontend && npm run test:e2e
```

**Итог прогона:** PASS / FAIL · Дата: ___________
