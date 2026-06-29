# 06. Backend Architecture (FastAPI)

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (раздел 8)
- `documentation/02_architecture/04_component_architecture.md`

## Architecture Style

- Layered/Clean hybrid:
  - Presentation (`routers`, `dependencies`, `response mappers`)
  - Application (`use cases`, `orchestrators`)
  - Domain (`entities`, `status policy`, `validation`)
  - Infrastructure (`repositories`, `external adapters`, `queue I/O`)

## Runtime Contract

| Layer | Allowed Dependencies | Forbidden Dependencies |
|---|---|---|
| Presentation | Application, Security | direct SQL, direct external I/O |
| Application | Domain, Infrastructure interfaces | framework-specific objects |
| Domain | none | DB/network/framework |
| Infrastructure | Domain contracts | business decision branching |

## Suggested Project Structure

```
backend/
  app/
    api/
      v1/
      dependencies/
    services/
    domain/
    repositories/
    integrations/
      onec/
      queue/
    security/
    observability/
    schemas/
    tests/
```

## Security Baseline

- JWT access token + refresh token flow.
- Hybrid API versioning: path `/api/v1` + optional header `X-API-Version`.
- Role-aware authorization checks (7-role baseline).
- RLS-aligned filtering in repository layer.
- Idempotency support for write endpoints.

## Error and Logging Model

- Structured JSON logs.
- Extended error envelope: `error_code`, `subcode`, `recovery_hint`.
- Correlation/request IDs for each request.
- Audit trail on all status transitions and privileged actions.

### Canonical Error Envelope

```json
{
  "request_id": "8a2b7c90-f8fb-4cb8-9dd3-9cfb57f2f129",
  "error_code": "ORDER_STATUS_CONFLICT",
  "subcode": "ONEC_AUTHORITATIVE_AFTER_SENT",
  "message": "Status transition is not allowed by policy",
  "recovery_hint": "Retry after manager action or open manual review",
  "details": {
    "order_id": "1d2f...",
    "from_status": "sent_to_manager",
    "to_status": "draft"
  }
}
```

## Backend Quality Gates

1. Contract tests for every public endpoint.
2. Migration-safe integration tests for order/status flows.
3. Static checks for dependency rule compliance.
4. Security checks for token and permissions handling.

## AsIs

- Реализация в `site/backend/app/`: роутеры `api/v1`, services, repositories, Alembic, pytest.
- Соглашения по слоям и аудит: `documentation/04_operations/13_development_standards.md`.

## ToBe

- Зафиксировать ADR по выбранной архитектуре.
- Подключить architecture tests и contract tests.
- Add endpoint-level throttling profiles and policy tests.

## SyncWithMaster

- Соответствует разделу 8 из `documentation/02_architecture/SVA_web_master_documentation.md`.
