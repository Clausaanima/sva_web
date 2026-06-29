# 12. Operations, Support and Roadmap

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (разделы 11, 13, 14)

## 12.1 SLA and Response Times

- Critical incident alert delivery: <= 2 minutes.
- Initial response to critical issue: <= 15 minutes.
- Incident resolution target: by severity tier policy.

## 12.2 Administrator Guide (summary)

- Monitor sync queues and API health.
- Validate scheduled tasks.
- Trigger manual sync and replay procedures.
- Verify log integrity and alerting.

### Action-by-Action SOP (daily)

1. Check API health endpoint and error rate dashboard.
2. Check queue folders (`outgoing`, `incoming`, `error`) for anomalies.
3. Verify latest successful full/delta sync timestamps.
4. Review top `sync_logs` errors and assign owner.
5. Confirm no unresolved critical alerts.

## 12.3 User Guide for 1C Managers (summary)

- Как сохранить настройки EPF.
- Как запустить синхронизацию.
- Как читать логи и обрабатывать ошибки.
- Когда эскалировать инцидент.

### Escalation Matrix

| Issue | First Line | Second Line | SLA |
|---|---|---|---|
| Invalid order payload | SalesManager | IntegrationOperator | same business shift |
| Queue processing failure | IntegrationOperator | 1C Lead | <= 30 min |
| API unreachable | IntegrationOperator | DevOps On-call | <= 15 min |
| Security anomaly | SecurityAuditor | Admin | immediate |

## 12.4 Support and Update Plan

- Weekly maintenance window.
- Monthly backlog triage.
- Quarterly resilience and security review.

## 12.5 Production Roadmap by Stages

Ниже зафиксирован полный маршрут выхода в production. Детализация тестирования, CI/CD, безопасности и наблюдаемости остается в профильных документах раздела `04_operations`, чтобы не дублировать их целиком.

| Stage | Focus | Key outputs | Exit gate |
|---|---|---|---|
| 1. Contract freeze and acceptance gates | Единый `v1` контракт и критерии релиза | `contract_v1.md`, `status_transition_matrix.md`, `release_checklist.md`, frozen OpenAPI | Formal sign-off от business/integration/1C/backend; no TBD/TODO |
| 2. Local EPF hardening | Идемпотентность, ошибки, операторский UX, безопасные очереди | Устойчивый локальный поток `PostgreSQL <-> 1C`, детерминированная обработка, operator actions | Повторные прогоны без дублей; типовые сбои закрываются оператором |
| 3. Automated tests and datasets | Репрезентативные данные + unit/integration/e2e/regression | Единый каталог тест-кейсов, release-blocking набор, отчетность red/green | Критичные тесты стабильны; релизные решения опираются на quality gates |
| 4. Staging integration (preprod) | Полный предпрод-контур и UAT/recovery | Протоколы smoke/UAT/recovery, список дефектов, go/no-go | Blocking-замечания закрыты; два зеленых прогона release-smoke |
| 5. CI/CD and release gates | Невозможность обхода обязательных проверок | Pipeline `validate -> test -> security -> build -> deploy-staging -> approve-prod -> deploy-prod`, change-record | Prod deploy блокируется при падении любого обязательного gate |
| 6. Observability and operations readiness | Метрики, алерты, runbook, матрица эскалации | Дашборды, пороги алертов, SOP/escalation/runbook, incident dry-run results | Команда восстанавливает типовые инциденты без участия разработки |
| 7. Production launch | Контролируемый deploy, post-deploy smoke, hypercare 24-72h | Release report, подтвержденные SLA/целостность данных, операционная передача | Нет Sev-1/Sev-2; формальное закрытие релиза и handover в operations |
| 8. Post-release and next cycle | Ретро, закрытие критичного техдолга, новый backlog | Обновленные SOP/checklist/alert thresholds, план Phase 2/3 инициатив | Утвержден измеримый backlog следующего цикла |

### Recommended timeline

- Week 1: stages 1-2
- Week 2: stage 3
- Week 3: stage 4
- Week 4: stages 5-6
- Week 5: stage 7 and stage 8 kickoff

### Production readiness checklist (minimum)

- Contract version `v1` approved and versioned.
- Release-blocking smoke/UAT fully green.
- CI/CD mandatory gates enabled and passing.
- Alerting and runbook verified by training incident.
- Backup and rollback plan validated before deploy.

## 12.6 Incident Recovery Scenarios

| Scenario | Trigger | Expected Result |
|---|---|---|
| Recovery-01 API outage | API unavailable > 5 min | backlog processed after recovery, no order loss |
| Recovery-02 Queue corruption | malformed file batch | files isolated in `error`, replay after fix |
| Recovery-03 Status conflict surge | many 409 conflicts | policy check + manual review queue cleared |

## AsIs

- Operational runbook and bootstrap logic already defined in master.

## ToBe

- Add role-specific SOPs and on-call rota details.
- Attach training artifacts for internal managers.

## SyncWithMaster

- Соответствует разделам 11, 13, 14 из `documentation/02_architecture/SVA_web_master_documentation.md`.
