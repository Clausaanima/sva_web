# SVA Web — структура репозитория

Корневая карта проекта после реорганизации (2026-05-15).

## `site/` — код и ресурсы сайта

| Путь | Назначение |
|------|------------|
| `site/frontend/` | Клиентское приложение (Next.js 15 + TypeScript) |
| `site/backend/` | API (FastAPI) |
| `site/resources/images/` | Медиа для витрины (фото товаров и т.п.) |
| `site/resources/brand/` | Бренд-макеты SVG (`sva-2.svg` … `sva-11.svg`) |

## `integration/` — интеграции вне веб-слоя

| Путь | Назначение |
|------|------------|
| `integration/1c/epf/` | Исходники внешней обработки `СинхронизацияСPostgreSQL` (1С ↔ PostgreSQL) |

## `documentation/` — проектная документация

Точка входа: [`documentation/00_docs_index.md`](documentation/00_docs_index.md).

- `01_business/` — бизнес, UX, требования
- `02_architecture/` — архитектура, БД, master-документ
- `03_integration/` — API, 1С, frontend-архитектура
- `04_operations/` — безопасность, QA, DevOps, **стандарты разработки** (`13_development_standards.md`), roadmap
- `05_appendix/` — OpenAPI, DBML, журнал конфликтов контрактов
- `06_page_descriptions/` — структура страниц сайта
- `07_style_guide/` — визуальный гайд и HTML-прототипы
- `planning/` — обзорный план вывода в production

## `development-plan/` — пошаговый план разработки

Точка входа: [`development-plan/README.md`](development-plan/README.md).  
Чеклист: [`development-plan/PROGRESS.md`](development-plan/PROGRESS.md).

## Стандарты разработки

- Документ: [`documentation/04_operations/13_development_standards.md`](documentation/04_operations/13_development_standards.md)
- Агенты: [`AGENTS.md`](AGENTS.md)
- Правила Cursor: [`.cursor/rules/`](.cursor/rules/)

## `project/` — вспомогательные материалы

| Путь | Назначение |
|------|------------|
| `project/database/scripts/` | Черновые SQL-скрипты схемы |
| `project/archive/` | Архив: собранный `.epf`, исходники дизайна (`.ai`, `.pdf`), заметки |

## `history/` — история проекта

Журнал версий документации: [`documentation/01_business/01_change_log.md`](documentation/01_business/01_change_log.md).  
События реструктуризации: [`history/STRUCTURE_CHANGELOG.md`](history/STRUCTURE_CHANGELOG.md).

## `.cursor/skills/` — навыки для Cursor Agent

- `1C/1c-unf-project-metadata-map/` — метаданные УНФ и маппинг EPF
- `design/corporate-SKILL.md` — UI SVA (токены из `documentation/07_style_guide/`)

---

**Удалено как избыточное:** папка `others/` (дубликаты навыков, временные `~$*.docx`, разрозненные копии), корневые `assets/`, `src/`, `plan_web/`.
