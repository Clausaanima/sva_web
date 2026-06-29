# История изменений структуры репозитория

## 2026-05-15 — Реорганизация корня проекта

### Было → стало

| Было | Стало |
|------|--------|
| `src/epf/` | `integration/1c/epf/` |
| `assets/image_flower/` | `site/resources/images/` |
| `documentation/guid_style/*.svg` | `site/resources/brand/` |
| `documentation/guid_style/` (md, html) | `documentation/07_style_guide/` |
| `plan_web/plan_web_production_roadmap.md` | `documentation/planning/web_production_roadmap.md` |
| `others/database/*.sql` | `project/database/scripts/` |
| `others/1C/*.epf`, `others/дизайн/*` | `project/archive/` |
| `others/курсор/.../corporate-SKILL.md` | `.cursor/skills/design/corporate-SKILL.md` (каноническая копия) |

### Удалено

- `others/` целиком после переноса нужного содержимого
- Временные файлы Microsoft Office (`~$*`)

### Обновлены ссылки

Во всех markdown-файлах: `doc/documentation/` → `documentation/`, `src/epf/` → `integration/1c/epf/`.

## 2026-05-15 — ADR-005 Frontend stack

- Принят **Next.js 15** вместо Flutter Web.
- Документы: `documentation/02_architecture/ADR-005_nextjs_frontend.md`, `08_frontend_nextjs_architecture.md`.
- Заготовка приложения: `site/frontend/`.

## 2026-05-15 — Очистка лишнего и выравнивание

### Удалено

- `site/frontend/.next/`, шаблонные SVG в `site/frontend/public/`
- `.cursor/skills/developer/` (пустая), `elegant-SKILL.md`, `premium-SKILL.md`
- `history/LEGACY_SOURCES.md` (битая таблица)
- `project/archive/1c-built/*.epf` (устаревший дубликат EPF)

### Перенесено

- Flutter-документы → `project/archive/docs-flutter/`
- `13_appendix_*.md` из `01_business/` → `documentation/05_appendix/`

### Исправлено

- `corporate-SKILL.md` привязан к SVA `style-guide.md`
- Ссылки в README и ADR-005; self-ref в `05_database_erd_and_schema.md`

## 2026-05-15 — План разработки

- Добавлена папка `development-plan/` (10 фаз, 52 шага, `PROGRESS.md`, `references/file-index.md`).
- `documentation/planning/README.md` — ссылка на пошаговый план.
