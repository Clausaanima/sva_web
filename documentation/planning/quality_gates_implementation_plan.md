# План внедрения quality gates (2026-05-20)

## SourceOfTruth

- `documentation/04_operations/13_development_standards.md` (пробелы аудита)
- `development-plan/phases/phase-09-cicd.md`

## Цель

Закрыть пробелы: CI, линтеры Python, базовые unit-тесты frontend, `conftest`, CI-seed без XLSX.

## Этапы

| # | Задача | Статус |
|---|--------|--------|
| 1 | `pyproject.toml` + Ruff + маркеры pytest | ✅ |
| 2 | `conftest.py`, `requirements-dev.txt` | ✅ |
| 3 | `scripts/seed_ci_minimal.py` (без XLSX) | ✅ |
| 4 | GitHub Actions: validate / integration / frontend-build | ✅ |
| 5 | Vitest: `lib/catalog/filters.test.ts` | ✅ |
| 6 | Корневые npm-скрипты, обновление `13_development_standards` | ✅ |
| 7 | Prettier (frontend) | ⬜ следующий шаг |
| 8 | Playwright E2E | ⬜ фаза 7 плана |
| 9 | GitLab pipeline (self-hosted) | ⬜ фаза 9, если не GitHub |

## Локальный прогон (как CI)

```bash
# unit (без БД)
cd site/backend && pip install -r requirements.txt -r requirements-dev.txt
ruff check app
pytest app/tests/test_catalog_search.py -q

# integration (нужен PostgreSQL)
alembic upgrade head
python scripts/seed_ci_minimal.py
pytest app/tests -q

# frontend
cd site/frontend && npm ci && npm run lint && npm run test && npm run build
```

## SyncWithMaster

При смене схемы БД или demo-user — обновить `seed_ci_minimal` / `seed_dev_data`.
