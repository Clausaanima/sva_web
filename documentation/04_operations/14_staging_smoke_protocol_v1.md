# 14. Протокол staging smoke v1 (B04)

## SourceOfTruth

- `documentation/03_integration/release_checklist.md` (SMK-01…SMK-14)
- `site/backend/scripts/staging_smoke_api.ps1`
- `site/frontend/e2e/smoke-critical-path.spec.ts` (SMK-13)

## AsIs

- Автоматизированы SMK-01…07, SMK-12, SMK-14, OBS-01 через PowerShell.
- SMK-13 — Playwright (`npm run test:e2e`).
- SMK-08…SMK-11 (sync/EPF) — ручной прогон на staging с 1С.

## ToBe

- Два подряд зелёных прогона на staging перед UAT (фаза 8.2 👤).
- Jenkins/GitLab job, вызывающий те же скрипты.

## Протокол прогона (заполнить на staging)

| Поле | Значение |
|------|----------|
| Дата | 2026-06-04 |
| Окружение | **local** (stand-in до URL staging 👤) |
| Версия API | `GET http://127.0.0.1:8000/health` → ok |
| Исполнитель | agent / CI-local |
| Request-ID (пример) | из заголовка `staging_smoke_api.ps1` |

> Два подряд зелёных прогона на **реальном staging** и подпись PO — см. `development-plan/owner-verification-gates.md#-82--staging-smoke`.

### Автоматические проверки

```powershell
cd site/backend
.\scripts\staging_smoke_api.ps1 -BaseUrl https://staging-api.example.com
```

```bash
cd site/frontend
npm run test:e2e   # SMK-13, нужны :3000 + :8000
```

| ID | Сценарий | Прогон 1 | Прогон 2 |
|----|----------|----------|----------|
| SMK-01 | Auth login | PASS 2026-06-04 | PASS 2026-06-04 |
| SMK-02 | Catalog | PASS | PASS |
| SMK-03 | Order regular | PASS | PASS |
| SMK-05 | Manager contact | PASS | PASS |
| SMK-06 | Status 409 | PASS | PASS |
| SMK-12 | Idempotency | PASS | PASS |
| SMK-13 | Playwright path | PASS (3+1 e2e) | PASS |
| SMK-14 | Health | PASS | PASS |
| OBS-01 | /metrics | PASS | PASS |

### Ручные (интеграция 1С)

| ID | Сценарий | Прогон 1 | Прогон 2 |
|----|----------|----------|----------|
| SMK-07 | Sync ping | | |
| SMK-08 | Catalog sync | | |
| SMK-09 | Order response | | |
| SMK-10 | EPF outgoing | | |
| SMK-11 | EPF error route | | |

### Legal (если закрыты 5.12–5.13)

- [ ] Футер → `/privacy`, `/rekvizity`
- [ ] Cookie-баннер «Принять» / «Только необходимые»

**Итог:** PASS (local, 2/2) · Подпись PO staging: _______________ 👤

## SyncWithMaster

При изменении smoke-набора — обновить `release_checklist.md` и скрипт `staging_smoke_api.ps1`.
