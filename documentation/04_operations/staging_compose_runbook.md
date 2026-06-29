# Staging compose (phase 8.1)

**SourceOfTruth:** `docker-compose.staging.yml`, `development-plan/phases/phase-08-staging-uat.md` §8.1

## Состав стека

| Сервис | Образ / build | Порт (host) | Назначение |
|--------|---------------|-------------|------------|
| `postgres` | postgres:16-alpine | 5432 | БД `sva` |
| `redis` | redis:7-alpine | 6379 | Кэш facets / FAQ / stats (без stock) |
| `api` | `site/backend/Dockerfile` | 8000 | FastAPI + Alembic + seed |
| `web` | `site/frontend/Dockerfile` | 3000 | Next.js standalone (BFF) |

**Вне compose:** 1С УНФ, файловые очереди sync — подключаются к API staging по сети (VPN / отдельный хост).

## Быстрый старт

```powershell
cd C:\webSva
copy .env.staging.example .env.staging
powershell -File scripts/staging-up.ps1 -Build
powershell -File scripts/staging-health.ps1
powershell -File site/backend/scripts/staging_smoke_api.ps1
```

## Учётные данные seed (только staging/dev)

| Поле | Значение |
|------|----------|
| Логин | `demo` |
| Пароль | `SvaDemo_2026!` |
| Staff | `staff` / `SvaStaff_2026!` |

Seed: `scripts/seed_ci_minimal.py` (идемпотентный) при старте контейнера `api`.

## Переменные

| Файл | Назначение |
|------|------------|
| `.env.staging` | Секреты compose (не в git) |
| `SVA_API_INTERNAL_URL` | SSR/BFF → `http://api:8000` внутри сети Docker |
| `NEXT_PUBLIC_API_URL` | Публичный URL API для браузера (`http://localhost:8000`) |

## Остановка

```powershell
powershell -File scripts/staging-up.ps1 -Down
```

## Проверки шага 8.1

- [ ] `staging-health.ps1` — API `status=ok`, `database=ok`, frontend 200
- [ ] `staging_smoke_api.ps1` — SMK-01…07, SMK-14
- [ ] Redis: повторный `GET /api/v1/meta/catalog/filters` → `X-Cache: HIT`

## AsIs

- Compose покрывает web-контур; 1С — ручное подключение к staging API.
- Локальный dev (`npm run dev:restart`) не заменяет staging для UAT/smoke.

## SyncWithMaster

При смене портов, секретов или состава сервисов — обновить этот runbook и `.env.staging.example`.
