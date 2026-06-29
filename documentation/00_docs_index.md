# SVA Web Documentation Map

## Purpose

Этот файл описывает структуру расширенного пакета документации и правила синхронизации с master-документом.

## Master Reference

- Primary source: `documentation/02_architecture/SVA_web_master_documentation.md`
- Canonical documentation hub: `documentation/README.md`
- Все документы пакета обязаны быть согласованы с master по терминам, статусам заказов, интеграционным ключам и SLA.

## Documentation Set

### 01. Business
- `documentation/01_business/README.md`
- Юридический чек-лист (РФ, B2B, ПДн, cookie, оферта): `documentation/01_business/04_legal_compliance_checklist_rf.md`

### 02. Architecture
- `documentation/02_architecture/README.md`
- `documentation/02_architecture/ADR-005_nextjs_frontend.md` (frontend stack: Next.js)

### 03. Integration
- `documentation/03_integration/README.md`

### 04. Operations
- `documentation/04_operations/README.md`
- **Стандарты разработки (код, структура, аудит):** `documentation/04_operations/13_development_standards.md`
- Production roadmap (all stages): `documentation/04_operations/12_operations_support_and_roadmap.md`
- **Production infrastructure (Yandex Cloud):** `documentation/04_operations/20_production_infrastructure_decision.md`
- Stage map: 1) Contract freeze, 2) EPF hardening, 3) Auto tests, 4) Staging/UAT, 5) CI/CD gates, 6) Observability/readiness, 7) Production launch, 8) Post-release cycle.

### 05. Appendix
- `documentation/05_appendix/README.md`
- `documentation/05_appendix/user_stories_full.md`, `acceptance_checklist.md`

### 06. Page Descriptions
- `documentation/06_page_descriptions/README.md`
- Реестр реализованного MVP: `documentation/06_page_descriptions/08_implemented_mvp_features.md`
- Гостевой доступ и auth-flow (mobile): `10_auth_and_guest_access_ux.md`
- Loading / error / maintenance: `11_feedback_loading_error_maintenance_ux.md`

### 07. Style Guide
- `documentation/07_style_guide/style-guide.md`
- Brand SVG assets: `site/resources/brand/`

### Planning
- `documentation/planning/web_production_roadmap.md` (обзор этапов до production)
- `documentation/planning/quality_gates_implementation_plan.md` (CI, Ruff, Vitest — статус внедрения)
- `documentation/planning/30_day_execution_backlog.md` (приоритеты 30 дней: owner/hours/Done, привязка к phase 7-9)
- `documentation/planning/epic_e01_b2b_access_admin_and_first_login.md` (Epic E01 / B11: код первого входа + админ-панель)
- `documentation/planning/week_01_execution_track.md` (неделя 1: B01/B03)
- `development-plan/` — **операционный пошаговый план** (52 шага: действия, проверки, файлы)

## Repository Layout (outside documentation/)

| Path | Role |
|------|------|
| `site/frontend/`, `site/backend/` | Application code |
| `site/resources/` | Static media and brand assets |
| `integration/1c/epf/` | 1C sync EPF sources |
| `project/` | SQL drafts, archive (`docs-flutter/`, design-source) |
| `development-plan/` | Пошаговый план разработки и `PROGRESS.md` |
| `.cursor/skills/` | Cursor agent skills |
| `.cursor/rules/` | Cursor agent rules (стандарты, development-plan, dev-restart) |
| `AGENTS.md` | Краткая инструкция для агентов |
| `history/` | Structure changelog |

## Consistency Rules

Каждый файл обязан содержать:
1. `SourceOfTruth`
2. `AsIs`
3. `ToBe`
4. `SyncWithMaster`

## Change Governance

- Обновления документации вносятся через PR и ревью.
- При изменении статусов заказа, API-контрактов или ключей синхронизации сначала обновляется master, затем тематические файлы.
- Новые ссылки в документации должны использовать структуру `documentation/*`.

## Coverage Summary Matrix (implementation-ready pass 2)

| Area | Contract Tables | Role Matrix | Endpoint Examples | UAT Expected Results | Status |
|---|---|---|---|---|---|
| 01-03 Business/UX | Yes | Partial | N/A | Yes | Completed |
| 04-05 Architecture/Data | Yes | Yes (RLS) | N/A | Indirect via QA docs | Completed |
| 06 Backend/API | Yes | Yes | Yes | Via QA + conflict log | Completed |
| 07-08 Integration/Frontend | Yes | Yes | Partial | Yes | Completed |
| 09-12 Sec/QA/Ops | Yes | Yes | N/A | Yes | Completed |
| 13 Appendix | Yes | N/A | Linked | Yes | Completed |
