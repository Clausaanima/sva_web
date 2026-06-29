# 01. Team and Roles

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (разделы 11, 13, 17)
- `documentation/03_integration/07_epf_sync_postgresql_spec.md`

## Core Roles

| Role | Responsibility | Key Deliverables |
|---|---|---|
| Product Owner | Бизнес-цели, приоритеты, acceptance | Roadmap, KPI, scope decisions |
| System Architect | Сквозная архитектура и стандарты | C4, ADR, integration contract |
| 1C Lead | Контур `1С:УНФ` и EPF | EPF spec, scheduled jobs, sync quality |
| Backend Lead | FastAPI, DB, API contracts | OpenAPI, service modules, security |
| Frontend Lead | Next.js / TypeScript UX/UI | Design-system (Tailwind + shadcn), OpenAPI client |
| DevOps Engineer | CI/CD, infra, observability | pipelines, environments, DR |
| QA Lead | Test strategy and quality gates | test matrix, UAT, regression |
| Security Engineer | Security baseline and audits | threat model, controls, reviews |

## Operational Roles (7-role product baseline)

| Product Role | Scope |
|---|---|
| Buyer | Place and track own orders |
| Decorator | Create project-oriented orders |
| BusinessOwner | Company-level visibility and approvals |
| SalesManager | Process and coordinate order lifecycle |
| IntegrationOperator | Operate sync flows and recovery |
| SecurityAuditor | Read-only security oversight |
| Admin | Full platform control |
| **SvaStaff** | B2B access admin UI (`/admin`): users, access codes, client links, message templates — see `13_admin_panel_b2b_access_ux.md` |

## RACI Matrix (high-level)

| Area | R | A | C | I |
|---|---|---|---|---|
| API contract | Backend Lead | Architect | 1C Lead, QA | Product Owner |
| Order status model | Architect | Product Owner | 1C Lead, Backend Lead | QA |
| EPF synchronization | 1C Lead | Architect | Backend Lead | DevOps |
| Production release | DevOps | Product Owner | QA, Backend, Frontend | Stakeholders |

## Sign-off Matrix for Implementation-Ready Docs

| Document Group | Required Sign-off |
|---|---|
| 04-07 technical contracts | Architect + Backend Lead + 1C Lead |
| 08-10 frontend/security/qa | Frontend Lead + Security Engineer + QA Lead |
| 11-12 ops/devops | DevOps + Product Owner |
| 01-03,13 business/ux | Product Owner + Architect |

## Communication Cadence

- Weekly architecture sync.
- Daily delivery standup (short status + blockers).
- Release readiness review before each deploy.
- Incident review within 24h after critical outage.

## AsIs

- Роли и ответственность присутствуют неявно по документам и фазам работ.
- Формализованная RACI-матрица ранее не была выделена отдельным артефактом.

## ToBe

- Закрепить владельца для каждого документа из пакета.
- Ввести обязательный review chain для критичных разделов (API/Security/Integration).

## SyncWithMaster

- Соответствует разделам 11, 13, 17 из `documentation/02_architecture/SVA_web_master_documentation.md`.
