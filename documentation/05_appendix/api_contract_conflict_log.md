# API Contract Conflict Log

## SourceOfTruth

- `documentation/03_integration/06_backend_endpoints_catalog.md`
- `documentation/05_appendix/openapi_sva_v1.yaml`
- `documentation/02_architecture/SVA_web_master_documentation.md` (sections 8, 16)

## Policy

- Dual-source governance: both markdown catalog and OpenAPI are normative.
- Any mismatch must be recorded here before release.
- Conflict severity:
  - `Critical`: can break client integration or status integrity
  - `Major`: semantic mismatch with fallback possible
  - `Minor`: docs consistency issue without runtime impact

## Current Conflicts

| ID | Severity | Area | Markdown | OpenAPI | Decision | Status |
|---|---|---|---|---|---|---|
| ACL-001 | Minor | Endpoint coverage | mentions `/api/v1/catalog/transit` | endpoint exists | Aligned | Closed |
| ACL-002 | Minor | Error semantics | extended envelope listed | `ErrorResponse` added | Aligned | Closed |
| ACL-003 | Minor | Versioning | hybrid model documented | `X-API-Version` parameter added | Aligned | Closed |
| ACL-004 | Major | Manager communication | manager messenger links required at approval step | `GET /orders/{id}/manager-contact` + `manager_contact` in order | Aligned | Closed |
| ACL-005 | Major | Delivery slot contract | day + half-day slot required and mirrored to 1C comment | `delivery_date` + `delivery_slot` required in `CreateOrderRequest` | Aligned | Closed |
| ACL-006 | Major | Change feedback | client must receive changed positions from 1C | `OrderSyncResponse.changes[]` + `manager_comment` added | Aligned | Closed |
| ACL-007 | Major | Catalog coverage | matrix listed 9 endpoints | 15 paths in OpenAPI | Catalog matrix expanded to full v1 set | Closed |
| ACL-008 | Major | Sync outgoing | master §8.2 optional `GET /sync/orders/outgoing` | not in OpenAPI v1 | File queues MVP; HTTP deferred (note in catalog) | Closed |
| ACL-009 | Minor | Tracing header | `X-Request-ID` required in conventions | missing in OpenAPI | `XRequestIdHeader` on all operations | Closed |
| ACL-010 | Minor | Transit errors | auth errors expected | only `200` on transit | `401`/`403` + `ErrorResponse` added | Closed |
| ACL-011 | Major | Order sync identity | example uses `order_id` | only `external_id_1c` | `order_id` added to `OrderSyncResponse` | Closed |
| ACL-012 | Minor | Folder naming | generic `in` in some docs | EPF uses `outgoing`/`incoming` | `contract_v1.md` §1.1 aliases documented | Closed |
| ACL-013 | Minor | Error sidecar | operator sidecar spec | EPF only incoming+error move | Documented as ToBe phase 6.3; as-is path in contract_v1 §1.7 | Closed |
| ACL-014 | Minor | request_id in files | required in contract | not in all EPF outgoing test payloads | Backend must set on write; EPF pass-through — phase 6 | Closed |

## Release Gate Rule

No `Critical` or `Major` open conflicts are allowed for release approval.

## AsIs

- Conflict log introduced in second deepening pass.

## ToBe

- Automate diff check between OpenAPI and endpoint catalog in CI.

## SyncWithMaster

- Aligned with sections 8 and 16 in `documentation/02_architecture/SVA_web_master_documentation.md`.
