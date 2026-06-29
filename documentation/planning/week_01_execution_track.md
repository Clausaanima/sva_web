# Неделя 1 — операционный трек (W1)

## SourceOfTruth

- [`30_day_execution_backlog.md`](30_day_execution_backlog.md) — B01, B03
- `development-plan/PROGRESS.md` — шаги 7.2, 7.4

## Цель недели

Закрыть критический тестовый контур: матрица статусов заказа (backend) + Playwright smoke (frontend).

## План по дням

| День | Задача | Владелец | Артефакт | Done |
|------|--------|----------|----------|------|
| D1 | B03: unit-тесты `validate_web_transition` | Backend | `test_order_status_policy.py` | ✅ |
| D2 | B03: API-тесты draft/terminal + CI seed | Backend | `test_order_status_api.py` | ✅ |
| D3 | B01: Playwright config + smoke spec | Frontend | `e2e/smoke-critical-path.spec.ts` | ✅ |
| D4 | B01: `data-testid` для login/checkout | Frontend | login/checkout testids | ✅ |
| D5 | CI job `e2e` + artifact report | DevOps | `.github/workflows/ci.yml` | ✅ |
| D6 | 3 локальных прогона e2e (`npm run dev:restart` + `test:e2e`) | QA | [`e2e_smoke_run_protocol_2026-05-27.md`](e2e_smoke_run_protocol_2026-05-27.md) | ✅ |
| D7 | Handoff: PROGRESS 7.2/7.4 → `[x]` | PO + Agent | PROGRESS | ✅ |

## Локальный прогон (D6)

```bash
# терминал 1 — из корня
npm run dev:restart

# терминал 2
cd site/frontend
npm install
npx playwright install chromium
npm run test:e2e
```

Ожидание: 1 прогон зелёный; для критерия B01 — 3 подряд.

## Критерии закрытия W1

- [x] B03: policy + API integration tests в репозитории
- [x] B01: Playwright smoke в репозитории
- [x] CI: job `e2e` с upload artifact при падении
- [x] 3 зелёных e2e прогона локально (2026-05-27)
- [x] PROGRESS: `7.2`, `7.4` → `[x]`

## SyncWithMaster

После закрытия W1 перейти к W2: B04 (staging smoke протокол), B05 (observability minimum).
