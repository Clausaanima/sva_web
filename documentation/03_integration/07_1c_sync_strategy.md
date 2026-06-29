# 07. 1C Synchronization Strategy

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (раздел 7)
- `documentation/02_architecture/SVA_web_master_documentation.md`
- `documentation/03_integration/07_epf_sync_postgresql_spec.md`

## Synchronization Model

- Direction A: `1С -> web` for master data (catalog, prices, stocks).
- Direction B: `web -> 1С` for order import and processing feedback.
- Transport: HTTP API + file queue resilience pattern.

## Contract Matrix by Flow

| Flow | Source | Target | Payload | Frequency | SLA |
|---|---|---|---|---|---|
| `CATALOG_FULL` | 1C EPF | API `/sync/catalog` | products+prices+stocks | on-demand + scheduled | <= 15 min |
| `CATALOG_DELTA` | 1C EPF | API `/sync/catalog` | changed products/prices/stocks | periodic | <= 5 min |
| `ORDER_EXPORT` | web/API | queue `outgoing` | order command JSON + delivery slot + manager contact snapshot | event-driven | <= 60 sec |
| `ORDER_RESPONSE` | 1C EPF | queue `incoming` + API update | response JSON | event-driven | <= 60 sec |

## Sync Modes

- Full sync (scheduled + manual)
- Delta sync (frequent updates for price/stock)
- Orders import (near real-time queue processing)

## Retry and Error Policy

- Network/transport failures: retry with bounded attempts.
- Validation/business failures: route to `error` and require operator action.
- Critical failures: alert and incident process.

### Retry Profile

| Type | Attempts | Backoff | Escalation |
|---|---|---|---|
| API transport | 5 | exponential | alert after exhaustion |
| Queue I/O transient | 3 | linear | operator notification |
| Business validation | 1 | none | manual review required |

## Status Harmonization

- Preserve canonical status matrix across web and `1С`.
- Reject invalid transitions with explicit log entry.

### Authoritative Rule (approved)

- After status `sent_to_manager`, `1С` is authoritative for forward transitions.
- web cannot downgrade status once `sent_to_manager` is reached.
- Manager processes order changes only in `1С`; web reflects resulting state and explanations.

## Manager Communication Model (R1)

- At submit-to-approval step, web returns messenger links of assigned manager.
- Payment and invoice negotiation happens via manager dialog channel (outside checkout transaction).
- System stores communication snapshot for audit (`manager_contact_snapshot`).

## Delivery Slot Contract

- Client selects:
  - `delivery_date`
  - `delivery_slot`: `first_half` or `second_half`
- Web sends both fields to integration payload.
- EPF writes a human-readable line into `ЗаказПокупателя.Комментарий` in `1С`.

## Negative Cases and Recovery

| Case | Behavior | Expected Recovery Result |
|---|---|---|
| Unknown status from 1C | reject status update | order unchanged, conflict audit logged |
| Invalid outgoing order file | move to `error` | error response generated + replay available |
| API unavailable during full sync | retries exhausted | package remains for replay, critical alert generated |
| Mapping not found in 1C | order processing fails | response with `status=error`, manual fix path |
| Delivery slot missing in payload | reject export/import | client receives validation error before approval step |
| 1C changed items during processing | sync response includes `changes[]` | client receives explicit change notification |

## AsIs

- В проекте подтверждена двусторонняя стратегия и операционная карта.

## ToBe

- Утвердить machine-readable JSON schemas для всех payload.
- Внедрить end-to-end correlation IDs.
- Add automated reconciliation report (web orders vs 1C docs).
- **Каталог — упаковка:** доп. реквизиты на форме номенклатуры в 1С:УНФ (`pack_quantity` / `pack_type`) → выгрузка в `products[]` full/delta-пакета → ingest в PostgreSQL (см. `development-plan` шаг **6.6**, затем расширение EPF и контракта).

## SyncWithMaster

- Соответствует разделу 7 из `documentation/02_architecture/SVA_web_master_documentation.md`.
