# 05. Database RLS, Backup and Migrations

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (разделы 6, 11)
- `documentation/02_architecture/05_database_erd_and_schema.md`

## Row Level Security (RLS)

### Role Baseline

- `Buyer`
- `Decorator`
- `BusinessOwner`
- `SalesManager`
- `IntegrationOperator`
- `SecurityAuditor`
- `Admin`

### RLS Matrix (core)

| Role | `orders` | `order_items` | `clients` | `sync_logs` |
|---|---|---|---|---|
| Buyer | R/W own client scope | R/W own orders | R own linked clients | None |
| Decorator | R/W delegated scope | R/W delegated scope | R own linked clients | None |
| BusinessOwner | R all company scope | R all company scope | R all company clients | None |
| SalesManager | R/W assigned clients | R/W assigned clients | R/W assigned clients | R limited |
| IntegrationOperator | R only | R only | R only | R/W operational |
| SecurityAuditor | R only | R only | R masked | R full |
| Admin | R/W full | R/W full | R/W full | R/W full |

### Scope Rules

1. Scope determined by `user_client_links`.
2. Sensitive fields (PII/tokens) masked for `SecurityAuditor` read views where needed.
3. `IntegrationOperator` cannot modify business entities.

## Backup and Restore Policy

| Policy | Value |
|---|---|
| Full backup | Daily |
| Incremental/WAL | Continuous / hourly checkpoints |
| Restore drill | Quarterly |
| RPO target | <= 15 min |
| RTO target | <= 4 hours |
| Retention | 35 days hot + archive by policy |

## Alembic Strategy

- One migration per logical change.
- No manual production schema patching outside migration pipeline.
- Migration naming: `YYYYMMDD_HHMM_<domain>_<change>`.
- Pre-deploy dry run on staging mandatory.

### Migration Quality Gate

1. forward apply on staging
2. smoke checks (read/write critical paths)
3. rollback rehearsal for destructive changes
4. sign-off by Backend + DevOps owners

## AsIs

- Базовые требования к RLS и backup описаны в master и database spec.
- Подробная Alembic policy не была выделена отдельно.

## ToBe

- Добавить шаблон Alembic revision с governance checks.
- Автоматизировать rollback rehearsal для критичных миграций.
- Add RLS policy tests in CI for role scope regressions.

## SyncWithMaster

- Соответствует разделам 6 и 11 из `documentation/02_architecture/SVA_web_master_documentation.md`.
