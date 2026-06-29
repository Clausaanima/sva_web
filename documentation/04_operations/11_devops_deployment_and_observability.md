# 11. DevOps, Deployment and Observability

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (раздел 11)

## 11.1 CI/CD Pipeline (GitHub Actions)

- Lint + test + security scan.
- Build artifacts and deploy per environment gates.
- Release notes generation with version tags.

### CI/CD Stages (action-by-action)

1. `validate`: lint + schema validation (OpenAPI/DBML/docs checks)
2. `test`: unit + integration + smoke
3. `security`: dependency scan + secrets scan
4. `build`: container image build + tag
5. `deploy-staging`: rollout + smoke gate
6. `approve-prod`: manual approval + change record
7. `deploy-prod`: rollout + post-deploy verification

## 11.2 Runtime Platform

- Containerized deployment (`Docker` / `Docker Compose` initially).
- Kubernetes-ready architecture for scaling phase.
- **Production topology (accepted 2026-06-22):** Yandex Cloud — 1× App VPS (web + api + redis + nginx) + Managed PostgreSQL + Object Storage STANDARD + CDN. Канон: `documentation/04_operations/20_production_infrastructure_decision.md`.

## 11.3 Environments

- `local`, `dev`, `staging`, `prod`.
- Configuration isolation and secrets separation mandatory.

## 11.4 Monitoring

- Application errors: Sentry.
- Metrics: Prometheus.
- Dashboards/alerts: Grafana.

### Core Alerts

| Alert | Condition | Severity | Action Owner |
|---|---|---|---|
| API error spike | 5xx > threshold for 5 min | High | DevOps |
| Order sync delay | > 60 sec sustained | High | IntegrationOperator |
| Delta sync delay | > 5 min | Medium | IntegrationOperator |
| Queue error growth | `error` files increasing continuously | High | 1C + DevOps |

## 11.5 Logging

- Centralized logs via ELK or Loki stack.
- Structured logging and correlation IDs.

## 11.6 Backup and Disaster Recovery

- Scheduled backup jobs and restore rehearsals.
- RTO/RPO targets aligned with business priorities.

### DR Runbook (short)

1. Declare incident and freeze writes if needed.
2. Restore last valid backup + WAL to target point.
3. Run consistency checks (`orders`, `status_history`, sync logs).
4. Resume traffic and monitor error budgets.

## AsIs

- DevOps and ops baseline documented at policy level in master.
- Production infrastructure decision documented: `20_production_infrastructure_decision.md`.
- Local/staging compose: `docker-compose.staging.yml` (postgres in compose — только dev/staging all-in-one).

## ToBe

- Implement full GitHub Actions workflows.
- Add infrastructure as code and policy-as-code checks.
- `docker-compose.prod.yml` (web + api + redis, DATABASE_URL → managed PG).
- Upload/import catalog photos to Object Storage; CDN URLs in DB.

## SyncWithMaster

- Соответствует разделу 11 из `documentation/02_architecture/SVA_web_master_documentation.md`.
