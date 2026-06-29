# 04. Component Architecture

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (sections 5, 7, 8)
- `documentation/02_architecture/SVA_web_master_documentation.md`
- `documentation/05_appendix/openapi_sva_v1.yaml`

## Backend Components (implementation-ready boundaries)

| Component | Responsibility | Depends On | Owned By |
|---|---|---|---|
| `AuthModule` | Login, refresh, token validation | `UsersRepo`, `SecurityModule` | Backend Lead |
| `CatalogModule` | Catalog read models, filters, transit listing | `CatalogRepo`, `PricingRepo` | Backend Lead |
| `OrdersModule` | Create orders, status transitions, history | `OrdersRepo`, `StatusPolicy` | Backend Lead |
| `SyncModule` | Intake 1C payloads, queue handlers | `OrdersModule`, `CatalogModule` | Backend + 1C Leads |
| `ObservabilityModule` | Structured logs, metrics, trace propagation | all components | DevOps Lead |

## 1C/EPF Components

| Component | Responsibility | Contract In | Contract Out |
|---|---|---|---|
| `EPF_UI` | Operator controls and logs | user actions | sync command triggers |
| `EPF_Exchange` | Outgoing/incoming/error queue processing | JSON files | 1C docs + response files |
| `EPF_Transport` | HTTP communication with API | sync payload | API response |
| `EPF_StateStore` | Local persistence for settings/state/logs | runtime state | fallback files |

## Component Contracts

### C-ORD-001 `OrdersModule.createOrder`
- Input: validated order DTO (client + items + metadata)
- Output: persisted order with initial status
- Errors: validation, authorization, stock constraint

### C-ORD-002 `OrdersModule.updateStatus`
- Input: order ID + target status + actor role
- Output: updated order + inserted history row
- Policy: if status >= `sent_to_manager`, 1C is priority owner

### C-SYNC-001 `SyncModule.ingestCatalog`
- Input: full/delta sync payload
- Output: upsert result counters
- Errors: schema mismatch, reference errors

## Dependency Rules

1. `CatalogModule` and `OrdersModule` cannot call each other's repositories directly.
2. `SyncModule` interacts only through module service interfaces.
3. `ObservabilityModule` is cross-cutting and dependency-safe.

## AsIs

- Components are documented and partially reflected in current EPF and docs.

## ToBe

- Add architecture tests enforcing dependency boundaries.
- Add interface signature table versioning.

## SyncWithMaster

- Aligned with sections 5, 7, 8 in `documentation/02_architecture/SVA_web_master_documentation.md`.
