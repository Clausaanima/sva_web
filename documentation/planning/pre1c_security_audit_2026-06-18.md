# Pre-1C Security Audit — OWASP + hardening

**Дата:** 2026-06-18  
**Статус:** открыт · gate до фазы 6 (вместе с UX audit)  
**Метод:** `owasp-top-10`, `security-and-hardening` skills; код `site/backend`, `site/frontend`  
**План закрытия:** [`development-plan/phases/phase-pre1c-gates.md`](../../development-plan/phases/phase-pre1c-gates.md) **P.21–P.32**  
**Стандарты:** [`09_security_standards.md`](../04_operations/09_security_standards.md)

---

## Сводка

| Severity | Кол-во | Закрытие |
|----------|--------|----------|
| **Critical** | 1 | **P.1** |
| **High** | 8 | **P.6, P.13, P.15, P.21–P.24, 12.9** |
| **Medium** | 10 | **P.25–P.30, 9.2** |
| **Low / Info** | 6 | **P.31, backlog / prod ops** |

**Сильные стороны (уже есть):** bcrypt, JWT + refresh rotation + `session_version`, HttpOnly BFF (ADR-011), RLS на orders/clients, parameterized SQL, login rate limit (11.12), staff guard на `/admin` API, generic 500.

---

## STRIDE по границам SVA

| Граница | Угрозы | Статус |
|---------|--------|--------|
| Browser → Next BFF | CSRF, open redirect, session hint forge | **P.6, P.21, P.28** |
| BFF → FastAPI | Token theft via XSS | CSP **P.27**; cookies OK |
| Client → FastAPI (direct) | Preview/AI bypass BFF | **P.15, P.22** |
| User → Orders API | Price tampering, IDOR | **P.1**; RLS OK, tests **P.30** |
| Anonymous → Catalog/AI | Data leak, SSRF, cost abuse | **P.22, P.31** |
| 1С → Sync (будущее) | Broken auth on sync | **P.32** design |
| Secrets / config | Default JWT password | **P.23** |

---

## Critical

### SEC-C1. Подмена цены в заказе (A01 / A04)

Клиент отправляет `price_rub` → сервер сохраняет без сверки с каталогом.

| | |
|---|---|
| **Файлы** | `orders_service.py`, `schemas/orders.py` |
| **Шаг** | **P.1** |
| **Fix** | Цена только из БД; `PRICE_MISMATCH`; pytest tamper |

---

## High

### SEC-H1. Open redirect `//evil.com` (A01)

`from.startsWith("/")` пропускает `//host` → уход с сайта после login.

| **Шаг** | **P.21** |
| **Fix** | Reject `//`, `\`; allowlist `^/[a-zA-Z0-9/_.-]*$` |

**Файлы:** `login-form.tsx`, `access.ts`, `auth-required-view.tsx`

---

### SEC-H2. Access-code preview без BFF (A07)

Прямой вызов backend; нет rate limit на preview.

| **Шаг** | **P.15** (+ rate limit **12.9**) |

---

### SEC-H3. Fitting-room AI без auth + SSRF (A01/A10)

`/fitting-room/ai/*` публичны; `image_url` → произвольный fetch.

| **Шаг** | **P.22** |
| **Fix** | Auth, BFF proxy, allowlist хостов, rate limit, cap payload |

**Файлы:** `fitting_room.py`, `fitting-room-ai-panel.tsx`, `ai-api.ts`

---

### SEC-H4. Middleware доверяет `sva_session=1` (A01)

Подделка cookie → проход gate без JWT.

| **Шаг** | **P.6** |
| **Fix** | Gate только по HttpOnly `sva_at` или server validation |

---

### SEC-H5. Секреты по умолчанию в config (A02/A05)

`jwt_secret_key`, `sva_api_password` с dev-default.

| **Шаг** | **P.23** |
| **Fix** | Fail startup в non-dev если default; CI secret scan (**9.2**) |

---

### SEC-H6. Каталог без auth (A01) — продуктовое решение

Цены доступны без JWT. Для B2B может быть неверно.

| **Шаг** | **P.31** 👤 |
| **Fix** | Либо `require_approved_user` на catalog, либо явно public + OpenAPI |

---

### SEC-H7. Rate limit только login (A07/A05)

| **Шаг** | **12.9** / **P.15**, **P.22** |
| **Fix** | Redis limiter: login, refresh, preview, activate, orders POST, AI |

---

### SEC-H8. Admin UI guard только на клиенте (A01)

| **Шаг** | **P.13** |
| **Fix** | Server layout staff check; backend уже `require_staff` |

---

## Medium

| ID | Тема | OWASP | Шаг |
|----|------|-------|-----|
| SEC-M1 | `/docs`, `/metrics` в prod | A05 | **P.24** |
| SEC-M2 | Access code SHA-256 без pepper | A02 | **P.25** |
| SEC-M3 | Legal markdown → `dangerouslySetInnerHTML` | A03 | **P.26** |
| SEC-M4 | CSP `unsafe-inline`, нет HSTS | A05 | **P.27** |
| SEC-M5 | BFF без Origin check / широкий proxy | A01 | **P.28** |
| SEC-M6 | `?code=` в URL welcome | A02 | **P.29** |
| SEC-M7 | Validation 422 с полными details | A05 | backlog |
| SEC-M8 | Sync API не реализован — риск дизайна | A01 | **P.32** |
| SEC-M9 | Нет pytest admin 403 / SEC-03 | A01 | **P.30** |
| SEC-M10 | X-Forwarded-For без trust proxy | A05 | **12.9** |

---

## Low / Informational

- Staff redirect `from.startsWith("/admin")` → `/administrator` — в **P.21**
- Deprecated `ACCESS_TOKEN_KEY` в constants — удалить при касании auth
- Dev `api-health-badge` → не в prod bundle
- `gigachat_verify_ssl=False` default — **P.23** prod profile

---

## OWASP Top 10 2021 — матрица покрытия

| OWASP | Риск в SVA | Шаги |
|-------|------------|------|
| **A01** Access Control | Price, catalog, admin UI, redirect | P.1, P.6, P.13, P.21, P.31 |
| **A02** Crypto | Defaults, access-code hash | P.23, P.25 |
| **A03** Injection | SQL OK; legal HTML | P.26; repos parameterized |
| **A04** Insecure Design | Client price, public AI | P.1, P.22 |
| **A05** Misconfiguration | Docs, CSP, CORS | P.24, P.27, prod checklist |
| **A06** Vulnerable Components | npm/pip audit | **9.2** CI |
| **A07** Auth Failures | Preview, rate limits | P.15, 12.9 |
| **A08** Integrity | Sync files (будущее) | P.32, 12.10 |
| **A09** Logging | Request ID есть; security events partial | backlog |
| **A10** SSRF | Fitting-room `image_url` | **P.22** |

---

## Release-blocking (из `09_security_standards.md`)

| Control | Audit |
|---------|-------|
| AuthN/AuthZ | Partial — fix P.1, P.6, P.13, P.22 |
| RLS | OK — add SEC-03 test **P.30** |
| Secrets | **P.23** |
| Audit logging | Admin audit OK; expand security events later |

---

## Gate rule (фаза 6)

```text
Фаза 6.1 НЕ начинается, пока:
  SEC Critical/High закрыты (P.1, P.6, P.13, P.15, P.21–P.24, 12.9)
  SEC Medium pre-1C (P.25–P.30, P.32) закрыты
  P.20 👤 включает чеклист безопасности §ниже
```

### Чеклист безопасности для 👤 P.20

1. [ ] Нельзя создать заказ с ценой 0.01 (tamper test)
2. [ ] Login redirect не уводит на `//evil.com`
3. [ ] `/admin` недоступен не-staff (UI + API 403)
4. [ ] Preview кода только через same-origin BFF
5. [ ] Fitting-room AI недоступен гостю / rate limited
6. [ ] Prod: нет `/docs` с интернета (или за VPN)
7. [ ] `npm audit` / `pip-audit` — нет critical в runtime deps

---

## Skills использованные

| Skill | Роль |
|-------|------|
| `owasp-top-10` | Категории A01–A10 |
| `security-and-hardening` | STRIDE, checklists |
| `sigil-scan` | Supply-chain (skills), опционально scan `site/` |

---

## SyncWithMaster

Новые security controls → обновить `09_security_standards.md` и при необходимости OpenAPI `security` scopes.
