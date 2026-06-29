# 09. Security Standards

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (раздел 9)
- `documentation/03_integration/06_backend_architecture_fastapi.md`

## 9.1 Authentication & Authorization

- JWT access + refresh token flow for users.
- Service tokens for system-to-system integration.
- RBAC + data scoping aligned with RLS.

### RBAC Matrix (7-role baseline)

| Role | Catalog | Orders Create | Orders Status Change | Sync Ops | Security Audit |
|---|---|---|---|---|---|
| Buyer | R | Yes | No | No | No |
| Decorator | R | Yes | No | No | No |
| BusinessOwner | R | Yes | Limited own scope | No | No |
| SalesManager | R | Yes (assigned scope) | Yes (assigned scope) | No | No |
| IntegrationOperator | R | No | Limited technical | Yes | Limited |
| SecurityAuditor | R masked | No | No | No | Full read |
| Admin | Full | Full | Full | Full | Full |

## 9.2 Data Protection

- TLS 1.2+ for all external communication.
- Encryption at rest for database and backups.
- PII minimization and retention controls per regulation.

## 9.3 OWASP Top 10 Mitigation

- Input validation and output encoding.
- Auth/session hardening.
- Access control enforcement.
- Dependency vulnerability scanning.
- Security headers and rate limiting.

### Release-Blocking Controls (approved: tiered progressive)

Blocking for release:
1. AuthN/AuthZ correctness.
2. RLS policy correctness.
3. Secret management baseline.
4. Audit logging for critical actions.

Roadmap (non-blocking first release but required later):
- full OWASP hardening completion,
- advanced DDoS policy tuning,
- periodic pentest automation.

## 9.4 Secrets Management

- No secrets in repository.
- Environment or vault-based secret distribution.
- Scheduled rotation for API keys/tokens.

## 9.5 Audit and Action Logging

- Audit login, permission changes, status transitions.
- Mask secrets and sensitive fields in logs.

## Security Test Scenarios

| Test ID | Scenario | Expected Result |
|---|---|---|
| SEC-01 | Expired token on protected endpoint | `401 AUTH_ERROR/TOKEN_EXPIRED` |
| SEC-02 | Buyer attempts sync endpoint | `403 FORBIDDEN/ROLE_SCOPE_DENIED` |
| SEC-03 | Cross-client order access | denied by RLS and API scope |
| SEC-04 | Status downgrade after sent_to_manager | `409 ORDER_STATUS_CONFLICT` + audit |

## AsIs

- Security baseline defined in master.
- Требуется дальнейшая детализация implementation-level controls.

## ToBe

- Add formal threat model review per release.
- Add periodic penetration testing.

## SyncWithMaster

- Соответствует разделу 9 из `documentation/02_architecture/SVA_web_master_documentation.md`.
