# 10. Testing and Quality Strategy

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (разделы 12, 15)
- `documentation/01_business/02_user_stories_and_use_cases.md`

## 10.1 Test Strategy

- Risk-based test planning with priority on orders and sync reliability.
- Traceability from requirements to test cases.

## 10.2 Test Levels

- Unit: domain rules, DTO validation, mappers.
- Integration: API-DB and EPF-integration contracts.
- E2E: complete order lifecycle across systems.

### Required Coverage Targets

| Layer | Minimum Target |
|---|---|
| Domain unit tests | >= 80% statements |
| API integration tests | >= 70% critical endpoint coverage |
| E2E critical flows | 100% pass on release candidate |

## 10.3 Performance Testing

- Load profile for catalog endpoints and sync ingestion.
- Stress profile for peak order events.

## 10.4 UAT

- Business-driven acceptance scenarios for buyer and manager roles.
- Sign-off checklist before production release.

### UAT Scenario Matrix (expected results)

| UAT ID | Role | Scenario | Expected Result |
|---|---|---|---|
| UAT-01 | Buyer | Create regular order | order in `draft/sent_to_manager` and visible in history |
| UAT-02 | Buyer | Create preorder from transit | order status `preorder` with proper annotation |
| UAT-03 | SalesManager | Process incoming order in 1C | `ЗаказПокупателя` created and response returned |
| UAT-04 | IntegrationOperator | Replay file from `error` | successful recovery or deterministic repeat error |
| UAT-05 | SecurityAuditor | Inspect audit logs | all critical events traceable by request ID |

## 10.5 Smoke and Regression

- Smoke on every deployment.
- Weekly regression on staging.

### Smoke Pack (release-blocking)

1. login/refresh
2. catalog load
3. order create
4. status update (allowed + denied transition)
5. sync ping
6. queue processing happy path

## Quality Gates

- Critical scenario pass rate = 100%.
- No open critical security defects.
- No unresolved data-consistency blockers.

## AsIs

- Test strategy and acceptance baseline already defined in master.

## ToBe

- Build automated test reporting dashboard.
- Enforce coverage threshold policy per module.

## SyncWithMaster

- Соответствует разделам 12 и 15 из `documentation/02_architecture/SVA_web_master_documentation.md`.
