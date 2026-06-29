# 04. System Architecture (C4)

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (разделы 5, 7, 8, 11)
- `documentation/02_architecture/SVA_web_master_documentation.md`
- `documentation/02_architecture/05_database_erd_and_schema.md`

## C4 Level 1: System Context

```mermaid
flowchart LR
    buyer["Buyer/Decorator/BusinessOwner"] --> webUi[Nextjs_WebUI]
    salesManager["SalesManager"] --> unfUi[UNF_UI]
    integrationOperator["IntegrationOperator"] --> epfUi[EPF_UI]
    webUi --> api[FastAPI_API]
    api --> postgres[(PostgreSQL)]
    epfUi --> epfCore[EPF_SyncCore]
    epfCore --> unfCore[UNF_Core]
    epfCore --> api
    api --> fileQueue[Queue_outgoing_incoming_error]
    fileQueue --> epfCore
```

## C4 Level 2: Container Responsibilities

| Container | Stack | Responsibility | Input | Output |
|---|---|---|---|---|
| Web UI | Next.js 15 (App Router, TypeScript) | Catalog/order UX, account area, SSR | REST JSON (`/api/v1`) | User actions, order commands |
| FastAPI API | Python/FastAPI | Domain logic, contracts, auth, sync endpoints | HTTP JSON, queue events | DB writes, sync responses |
| PostgreSQL | PostgreSQL 16+ | Transactional storage and read models | SQL writes | Read datasets, materialized views |
| EPF Sync Core | 1C EPF | 1C/web transport, queue processing, retries | Queue files, API payload | 1C docs, response files, logs |
| 1C Core (UNF) | 1С:УНФ | Master data and accounting workflows | EPF operations | Catalog/orders statuses |

## C4 Level 3: Integration Interfaces

| Interface ID | Producer | Consumer | Protocol | Contract |
|---|---|---|---|---|
| IF-API-001 | EPF | FastAPI | HTTPS POST | `sync/catalog` full/delta payload |
| IF-API-002 | EPF | FastAPI | HTTPS POST | `sync/ping` |
| IF-API-003 | EPF | FastAPI | HTTPS POST | `sync/orders/response` |
| IF-FQ-001 | FastAPI | EPF | File JSON | `outgoing` order files |
| IF-FQ-002 | EPF | FastAPI | File JSON | `incoming` response files |
| IF-FQ-003 | EPF | Operator | File JSON | `error` problematic files |

## Canonical SLO/SLA Profile (approved)

- Order sync latency: `<= 60 sec` (balanced profile).
- Delta sync latency: `<= 5 min`.
- Full sync completion: `<= 15 min`.
- API availability target: `>= 99.5%`.
- Critical alert dispatch: `<= 2 min`.

## Architectural Decision Records (mandatory set)

| ADR ID | Decision | Status |
|---|---|---|
| ADR-001 | Dual transport: API + file queue fallback | Accepted |
| ADR-002 | 1C master priority after `sent_to_manager` | Accepted |
| ADR-003 | RLS mandatory for user-facing datasets | Accepted |
| ADR-004 | OpenAPI + docs dual-source with conflict log | Accepted |
| ADR-005 | Frontend: Next.js instead of Flutter Web | Accepted |

См. [`ADR-005_nextjs_frontend.md`](ADR-005_nextjs_frontend.md).

## AsIs

- C4-lite exists and integration boundaries are clear.
- EPF and queue based operations are implemented in repo artifacts.
- Web UI container: Next.js scaffold in `site/frontend/` (ADR-005).

## ToBe

- Add environment-specific deployment views (dev/stage/prod) to C4 set.
- Maintain ADR changelog per release with explicit impact section.

## SyncWithMaster

- Aligned with sections 5, 7, 8, 11 in `documentation/02_architecture/SVA_web_master_documentation.md`.
