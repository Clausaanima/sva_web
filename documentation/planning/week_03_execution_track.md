# W3 — UX recovery + regression + preorder e2e

## Выполнено (2026-06-04)

| ID | Артефакт | Проверка |
|----|----------|----------|
| B06 | `site/frontend/src/lib/feedback/query-recovery.ts` | Каталог, checkout (profile/clients), orders — `refetch()` вместо `reload()` |
| B07 | `documentation/04_operations/16_regression_matrix_v1.md`, `.github/workflows/regression-nightly.yml` | REG-001…010, Vitest 9/9 |
| B02 | `e2e/smoke-preorder-transit.spec.ts` | 2/2 e2e PASS локально |
| B04 (local) | `14_staging_smoke_protocol_v1.md` | smoke API 2/2 PASS |

## Остаётся 👤

- 8.2: два прогона на **реальном staging** + подпись PO
- 8.3: UAT по ролям
- 7.5 → `[x]` после первого зелёного nightly в GitHub Actions
