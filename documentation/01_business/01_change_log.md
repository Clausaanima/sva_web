# 01. Document Versioning and Change Log

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (раздел 17)
- `documentation/00_docs_index.md`

## Versioning Policy

- `MAJOR`: breaking changes в архитектуре, API, интеграционном контракте.
- `MINOR`: добавление новых функций/разделов без breaking impact.
- `PATCH`: редакционные корректировки и уточнения формулировок.

## Change Log

| Version | Date | Author | Scope | Impact |
|---|---|---|---|---|
| 1.2.8 | 2026-05-20 | AI + Product Owner | План: шаги **5.11–5.13** (legal + cookie), `legal/README`, gates 👤 | Medium |
| 1.2.7 | 2026-05-20 | AI + Product Owner | Юридический чек-лист РФ для B2B-сайта: `04_legal_compliance_checklist_rf.md` | Medium |
| 1.2.6 | 2026-05-22 | AI + Product Owner | **Guest access & auth UX docs:** `10_auth_and_guest_access_ux.md`, `11_feedback_loading_error_maintenance_ux.md`; матрица §8; mobile чеклисты; OpenAPI `/meta/company/*`; phase-04/05 middleware | High |
| 1.2.5 | 2026-05-20 | AI + Product Owner | **MVP web features:** корзина in-stock/transit, профиль B2B (stats, clients, PATCH me), заказы с составом, FAQ из БД + nav «Помощь», OpenAPI/DBML/endpoints catalog, `08_implemented_mvp_features.md` | High |
| 1.2.4 | 2026-05-15 | AI + Product Owner | **Contract freeze v1 (pending PO sign-off):** OpenAPI 1.0.0, contract_v1, status matrix, release_checklist, conflict log ACL-001…014 closed | High |
| 1.2.3 | 2026-05-15 | AI + Product Owner | 👤 owner gates: 16 точек проверки владельцем, AGENT-handoff-protocol, Cursor rule | Medium |
| 1.2.2 | 2026-05-15 | AI + Product Owner | Папка `development-plan/`: 52 пошаговых шага, PROGRESS, file-index | Medium |
| 1.2.1 | 2026-05-15 | AI + Product Owner | Очистка репо: архив Flutter, перенос appendix, выравнивание skills и AsIs frontend | Medium |
| 1.2.0 | 2026-05-15 | AI + Product Owner | ADR-005: Next.js вместо Flutter Web; C4, заготовка `site/frontend/` | High |
| 1.1.0 | 2026-05-15 | AI + Product Owner | Реструктуризация репозитория (`site/`, `integration/`, `project/`, `history/`) | Medium |
| 1.0.0 | 2026-04-15 | AI + Product Owner | Initial documentation package baseline | High |

## Mandatory Change Entry Template

- Document: `path/to/file`
- Change type: `MAJOR/MINOR/PATCH`
- Reason: бизнес/техническое основание
- Affected systems: `1С`, API, DB, Frontend, DevOps
- Backward compatibility: yes/no + notes
- Validation needed: test/checklist link

## Change Approval Workflow

1. Author updates file + related `SourceOfTruth`.
2. Domain owner review:
   - API/Backend: Backend Lead
   - 1C integration: 1C Lead
   - Security: Security Engineer
   - UX/UI: Frontend Lead + Product Owner
3. QA verifies traceability impact.
4. Final approval by Architect or Product Owner (depending on scope).

## Breaking Change Protocol

- All MAJOR changes must include:
  - migration path,
  - rollback notes,
  - deprecation timeline,
  - impacted artifacts list (`OpenAPI`, `DBML`, runbooks, tests).

## AsIs

- В master определены правила управления изменениями.
- Единая таблица истории по всем файлам пакета еще не велась.

## ToBe

- Вести change log регулярно для каждого файла из пакета.
- Добавить процесс утверждения изменения владельцем домена.

## SyncWithMaster

- Соответствует разделу 17 из `documentation/02_architecture/SVA_web_master_documentation.md`.
