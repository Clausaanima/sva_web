# SVA Web — инструкции для агентов (Cursor)

## Назначение

Краткая точка входа. **Полные стандарты:** [`documentation/04_operations/13_development_standards.md`](documentation/04_operations/13_development_standards.md).

## Репозиторий

| Зона | Путь |
|------|------|
| Frontend | `site/frontend/` (Next.js 15, App Router, `@/` imports) |
| Backend | `site/backend/` (FastAPI, `app/api/v1`, services, repositories) |
| API-контракт | `documentation/05_appendix/openapi_sva_v1.yaml` |
| Документация | `documentation/00_docs_index.md` |
| План работ | `development-plan/PROGRESS.md` |

## Обязательные правила

1. **Contract-first:** меняешь API → OpenAPI → backend → `npm run generate:api` во frontend.
2. **Слои backend:** router → service → repository; без SQL в роутерах.
3. **Frontend:** UI в `components/features/`, API через `lib/api/client.ts`, фильтры каталога — в URL.
4. **Минимальный diff:** не рефакторить и не расширять scope без запроса.
5. **development-plan + 👤:** handoff владельцу, не ставить `[x]` без явного «да».
6. **Секреты:** не коммитить `.env`; не хардкодить production-ключи.
7. **Копирайт UI:** русский для пользователя; латиница — сорта, бренды, технические метки.

## Cursor rules (автоматически)

- `project-development-standards.mdc` — всегда
- `site-frontend-standards.mdc` — при работе с `site/frontend/**`
- `site-backend-standards.mdc` — при работе с `site/backend/**`
- `development-plan-owner-gates.mdc` — шаги плана с проверкой владельца

## Skills

- `1C/1c-unf-project-metadata-map` — метаданные УНФ, EPF
- `design/corporate-SKILL.md` — UI-токены SVA
- `accessibility` — WCAG 2.2, a11y-аудит (из `skills-lock.json`)
- `web-quality-audit`, `best-practices`, `performance`, `core-web-vitals` — [web-quality-skills](https://github.com/addyosmani/web-quality-skills) (`.agents/skills/`)
- `security-and-hardening` — [agent-skills](https://github.com/addyosmani/agent-skills) (STRIDE, auth, input, secrets)
- `owasp-top-10` — OWASP Top 10 2021 (аудит уязвимостей web/API)
- `sigil-scan` — локальный сканер угроз в коде/skills (supply chain); Snyk: High Risk — использовать для аудита, не как runtime
- `seo` — техническое SEO, meta, structured data
- `frontend-design` — выразительный UI без generic AI-эстетики
- `bash-defensive-patterns` — безопасные shell-скрипты и CI

## Dev

```bash
# из корня репозитория
npm run dev:restart
```

Frontend: http://127.0.0.1:3000 · Backend: http://127.0.0.1:8000

## Тесты и CI (локально)

```bash
# backend: unit без БД
cd site/backend && pip install -r requirements-dev.txt
ruff check app
set SVA_SKIP_INTEGRATION=1&& pytest app/tests -q

# backend: полный (PostgreSQL + seed)
alembic upgrade head
python scripts/seed_ci_minimal.py
pytest app/tests -q

# frontend
cd site/frontend && npm run lint && npm run test && npm run build

# e2e (нужны backend :8000 + frontend :3000)
cd site/frontend && npm run test:e2e
```

GitHub Actions: `.github/workflows/ci.yml`
