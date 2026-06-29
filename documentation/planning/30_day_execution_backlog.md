# 30-дневный backlog исполнения (архитектор + разработка + UX)

## SourceOfTruth

- `documentation/04_operations/13_development_standards.md`
- `development-plan/PROGRESS.md`
- `development-plan/phases/phase-07-testing.md`
- `development-plan/phases/phase-08-staging-uat.md`
- `development-plan/phases/phase-09-cicd.md`
- `documentation/03_integration/release_checklist.md`

## AsIs

Базовые quality gates уже внедрены (CI workflow, Ruff, Vitest, `conftest.py`, `seed_ci_minimal.py`), но фазы 7-9 в `development-plan/PROGRESS.md` пока в статусе `[ ]`. Нужен практический execution backlog с владельцами, оценкой и критериями готовности.

## ToBe

- За 30 дней закрыть приоритетные задачи по тестам, наблюдаемости, UX-восстановлению и подготовке к staging/UAT.
- Синхронизировать результат с шагами 7.x, 8.x, 9.x и зафиксировать артефакты в документации/CI.

## SyncWithMaster

Если меняются этапы roadmap или критерии quality gates, обновить:
1) этот backlog, 2) `13_development_standards.md`, 3) соответствующие шаги `development-plan/phases/*`.

---

## Роли владельцев

| Роль | Зона ответственности |
|---|---|
| Архитектор | решения по observability/SLO, критерии readiness, правила release |
| Backend-разработчик | API/БД тесты, smoke/recovery сценарии, CI integration |
| Frontend-разработчик | Vitest/RTL/Playwright, UX loading-error-empty/retry |
| DevOps | staging, CI/CD jobs, artifacts, approve-prod flow |
| QA | regression matrix, UAT протокол, дефект-триаж |
| Product Owner | приоритизация, acceptance, sign-off 👤 |

---

## Backlog (Top-10 на 30 дней)

| ID | Приоритет | Задача | Владелец | Оценка (часы) | Фаза/шаг | Критерий Done | Статус |
|---|---|---|---|---:|---|---|---|
| B01 | P0 | Playwright smoke: `login → catalog → cart → checkout → orders` | Frontend + QA | 18 | 7.4 | 3 прогона подряд зелёные, видео/скриншоты в artifact | **✅** 3/3 локально |
| B02 | P0 | E2E preorder: `transit → preorder order` | Frontend + QA | 10 | 7.4 | Отдельный e2e тест стабилен, покрывает `is_preorder` | **✅** `smoke-preorder-transit.spec.ts` |
| B03 | P0 | Backend integration pack по матрице статусов заказа | Backend | 14 | 7.2 | Все переходы из `status_transition_matrix.md` покрыты тестами | **✅** |
| B04 | P0 | Staging smoke протокол v1 | QA + DevOps | 12 | 8.2 | Подписанный протокол PASS | **~** скрипт + doc, staging 👤 |
| B05 | P1 | Observability minimum | Архитектор + DevOps | 16 | 8.1 / 8.4 | Дашборд + 3 alert + runbook | **~** `/metrics` + runbook |
| B06 | P1 | UX recovery pass: единые retry/error/empty для critical экранов | Frontend | 14 | 7.3 / 8.3 | Каталог/Checkout/Orders имеют единый recovery-паттерн | **✅** `query-recovery.ts` |
| B07 | P1 | Regression набор REG-001…REG-010 с трассировкой к user stories | QA + Backend + Frontend | 20 | 7.5 | Матрица REG опубликована, прогон в CI nightly | **✅** `16_regression_matrix_v1.md` + nightly workflow |
| B08 | P1 | Security gates CI: secret scan + dependency scan + policy | DevOps + Архитектор | 10 | 9.2 | CI блокирует merge при critical findings |
| B09 | P2 | approve-prod flow + change record | DevOps | 8 | 9.3 | Нельзя deploy без approve; лог approve сохраняется |
| B10 | P2 | Dry-run release с искусственно красным тестом | DevOps + QA | 8 | 9.4 | Зафиксирован сценарий, prod deploy корректно блокируется |
| **B11** | **P0** | **Epic E01:** код первого входа + админ-панель B2B (`/welcome`, `/admin`) | Backend + Frontend + PO 👤 | **~90** | E01 §DoD | См. [`epic_e01_b2b_access_admin_and_first_login.md`](epic_e01_b2b_access_admin_and_first_login.md) | **⬜** |

> **B11** — отдельный эпик (~12–15 дн.), не укладывается в оставшиеся недели W1–W4 без сдвига приоритетов; планировать как **следующий спринт** или замену части P2-задач по решению PO.

---

## Календарный план (4 недели)

| Неделя | Фокус | Задачи |
|---|---|---|
| W1 | Тесты критического пути | B01, B03 |
| W2 | Staging и видимость | B04, B05 |
| W3 | UX и regression | B06, B07 |
| W4 | CI/CD hardening | B08, B09, B10, + B02 (если не вошёл в W1) |

---

## Что делать в `PROGRESS.md` по итогам

- После закрытия B01-B03 обновить статусы: `7.2`, `7.4` → `[~]`/`[x]` по факту.
- После B04-B06 обновить: `8.1`, `8.2`, `8.3`.
- После B08-B10 обновить: `9.2`, `9.3`, `9.4`.
- Шаги с 👤 закрывать только после handoff и явного подтверждения владельца.

---

## Минимальный Definition of Done для каждого backlog-item

1. Код/конфиг в репозитории.
2. Автопроверка в CI (или documented manual check, если CI этап ещё в работе).
3. Обновлены релевантные docs (`planning`/`operations`/`development-plan`).
4. Для пользовательских задач — скрин/видео или протокол прогона.

