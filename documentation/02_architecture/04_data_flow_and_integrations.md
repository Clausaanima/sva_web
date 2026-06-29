# 04. Data Flow and Integrations

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (разделы 5, 7)
- `documentation/02_architecture/SVA_web_master_documentation.md`
- `documentation/03_integration/07_1c_sync_strategy.md`

## Integration Landscape

- `1С -> API` (catalog, prices, stocks; full/delta)
- `API -> 1С` (orders responses or queue coordination)
- File queue: `outgoing/incoming/error` for resilient exchange
- Optional integrations: MinIO/S3, Telegram alerts

## Data Flow Diagram

```mermaid
flowchart TD
    unfData[UNF_MasterData] --> epfExport[EPF_ExportJSON]
    epfExport --> apiIngest[API_SyncEndpoint]
    apiIngest --> pgData[PostgreSQLTables]
    webOrders[WebOrders] --> outQueue[OutgoingQueue]
    outQueue --> epfImport[EPF_OrderImport]
    epfImport --> unfOrder[UNF_OrderDocument]
    epfImport --> inQueue[IncomingResponseQueue]
    inQueue --> apiStatus[API_StatusUpdate]
```

## Interface Contract Matrix

| Flow | Trigger | Input Contract | Validation | Output Contract |
|---|---|---|---|---|
| `1С -> API full` | schedule/manual | `sync_type=full` + products/prices/stocks arrays | schema + key uniqueness | accepted/errors counters |
| `1С -> API delta` | frequent schedule | `sync_type=delta` + changed entities only | schema + stale timestamp guard | accepted/errors counters |
| `web -> 1С orders` | order ready status | outgoing order file | required fields + status allowlist | `1С` doc creation or error |
| `1С -> web response` | EPF completion | incoming response file | UUID/order mapping + transition check | updated status + history row |

## Sync SLA and Priority Policy

- SLA profile: balanced
  - orders `<= 60 sec`
  - delta `<= 5 min`
  - full `<= 15 min`
- Conflict policy: after `sent_to_manager`, `1С` is authoritative source for progression.

## Negative Cases and Expected Recovery

| Case | Detection | Expected Recovery |
|---|---|---|
| Invalid JSON in outgoing | parser failure | move file to `error`, create error response, manual replay |
| API timeout during catalog sync | request timeout | retry up to configured attempts, alert on exhaustion |
| Unknown status transition | transition validator | reject update, write audit entry, manual review |
| Missing product mapping in 1С | lookup failure | reject order line, keep payload in error queue |

## Integration Controls

- Retries for transport failures.
- Validation before applying status transition.
- Error isolation in `error` queue.
- Correlation ID requirement for traceability.
- Audit entries for every rejected transition.

## AsIs

- Двусторонний обмен и queue pattern подтверждены.
- Часть мониторинговых интеграций (например, Telegram alerting) описана как target.

## ToBe

- Внедрить единый schema registry для JSON payload.
- Добавить automated replay tooling и idempotency guard.
- Add machine-readable transition policy linked to API and EPF validators.

## SyncWithMaster

- Соответствует разделам 5 и 7 из `documentation/02_architecture/SVA_web_master_documentation.md`.
