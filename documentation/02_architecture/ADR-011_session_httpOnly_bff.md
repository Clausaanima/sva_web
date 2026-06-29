# ADR-011: Сессия HttpOnly через Next.js BFF-lite

## Status

**Accepted** (2026-06-10) — PO: да на закрытие 11.3, переход к 11.4

## Context

### AsIs (код на 2026-06-10)

| Компонент | Поведение | Риск |
|-----------|-----------|------|
| `lib/api/token.ts` | `access` и `refresh` в **localStorage** | XSS → кража токенов |
| `lib/auth/session.ts` | Дублирует **access** в JS-доступной cookie `sva_access_token` | Двойная поверхность атаки |
| `middleware.ts` | Gate по cookie `sva_access_token` | Работает, но cookie не HttpOnly |
| `lib/api/client.ts` | Bearer из `getAccessToken()` (localStorage) | Рассинхрон с middleware |
| `lib/api/session-refresh.ts` | Refresh body с `refresh_token` из localStorage | То же |
| FastAPI `/api/v1/auth/*` | Возвращает JSON `{ access_token, refresh_token }` | Контракт OpenAPI **не меняется** |

JWT на backend: access **15 мин**, refresh **7 дней** (`jwt_access_expire_minutes`, `jwt_refresh_expire_days`).

### Решение владельца (2026-06-10)

- **BFF-lite:** браузер ходит на **Next.js Route Handlers** (`/api/auth/*`), Next проксирует на FastAPI и ставит **HttpOnly** cookies.
- **Не** вариант «FastAPI сам ставит Set-Cookie» (CORS/cross-origin сложнее для SPA).
- Остатки и Redis — по ADR-010; к auth не относится.

### Требования

- `documentation/04_operations/09_security_standards.md` — AuthN, короткоживущий access.
- `documentation/01_business/legal/cookie_policy.md` — сессия = **необходимые** cookie, согласие баннера не требуется.
- Фаза 11.7+ SSR: server components читают сессию через `cookies()` на Next, не через localStorage.

## Decision

### 1. Архитектура потока

```
Браузер                         Next.js (BFF)                    FastAPI
   |                                 |                              |
   | POST /api/auth/login            | POST /api/v1/auth/login      |
   | { username, password }          | ---------------------------> |
   |                                 | <----- JSON tokens ----------|
   | <----- Set-Cookie HttpOnly -----| (не отдаёт tokens в body)    |
   |                                 |                              |
   | GET /catalog (client)           |                              |
   | Cookie: sva_at                  |                              |
   | openapi-fetch credentials:include                              |
   | Authorization: Bearer (optional server-side read of cookie)  |
```

**Правило:** Client Components **никогда** не получают сырой JWT. Профиль — через `GET /api/me` (Next) или props с Server Component.

### 2. Имена и флаги cookie

| Cookie | Содержимое | HttpOnly | Secure | SameSite | Path | Max-Age |
|--------|------------|:--------:|:------:|:--------:|------|---------|
| `sva_at` | JWT access | ✓ | prod only | Lax | `/` | 15 мин (как JWT) |
| `sva_rt` | JWT refresh | ✓ | prod only | **Strict** | `/api/auth` | 7 дней |

- `Secure`: `true` если `NODE_ENV === 'production'`.
- Dev (`http://127.0.0.1:3000`): `Secure: false`.
- **Удалить** запись `sva_access_token` / `sva_refresh_token` из localStorage.
- **Удалить** `setSessionCookie()` из client JS.

`middleware.ts` проверяет наличие **`sva_at`** (или валидность не декодирует — optimistic gate, как сейчас).

### 3. Route Handlers (Next.js)

| Handler | Действие |
|---------|----------|
| `POST /api/auth/login` | Proxy login → set `sva_at`, `sva_rt` → `{ ok: true }` |
| `POST /api/auth/refresh` | Читает `sva_rt` из cookie → proxy refresh → ротация cookies |
| `POST /api/auth/logout` | Proxy logout + revoke → clear cookies |
| `GET /api/me` | Читает `sva_at` → proxy `GET /api/v1/me` → JSON профиля (без токена) |

Реализация: `cookies().set()` / `cookies().delete()` из `next/headers` (async в Next 15).

### 4. API client (browser)

- `createApiClient`: `credentials: "include"` на fetch.
- **Убрать** чтение Bearer из localStorage в browser.
- Вариант A (MVP 11.4): Route Handler **`/api/proxy/[...path]`** не вводим; client шлёт Bearer, получая access **только** через внутренний helper, который на **сервере** читает cookie, на **клиенте** — запросы идут same-origin через тонкий wrapper.

**Уточнение для 11.4 (принято в ADR):**

- **Browser client:** все mutating/authorized вызовы к FastAPI идут через **same-origin** `fetch("/api/...")` Route Handlers **или** openapi client с `credentials: "include"` + backend принимает cookie (не в MVP).
- **Выбранный путь MVP:** openapi-fetch с `credentials: "include"`; access token передаётся в `Authorization` header, который **Route Handler middleware на Next не используется** — вместо этого **тонкий паттерн**:

  1. Login/logout/refresh — только Route Handlers.
  2. Для API v1 из browser: **`/api/backend/[...path]`** proxy (один catch-all) добавляет `Authorization: Bearer <sva_at>` из HttpOnly cookie на сервере.

Это один дополнительный файл `app/api/backend/[...path]/route.ts` — всё ещё BFF-lite, без дублирования каждого эндпоинта.

*(Если proxy слишком тяжёлый для MVP — fallback: short-lived access в memory на client после login via `/api/me` session bootstrap; **отклонено** — снова XSS surface.)*

**Итоговое MVP 11.4:** catch-all proxy ` /api/backend/*` → FastAPI с подстановкой Bearer из `sva_at`.

### 5. Refresh (согласование с 11.2)

- `session-refresh.ts` (11.2) вызывает `POST /api/v1/auth/refresh` с body — **заменить** на `POST /api/auth/refresh` (same-origin, cookie `sva_rt`).
- Mutex single-flight **сохраняется**.
- При неуспехе refresh: clear cookies, redirect `/auth-required` (как сейчас).

### 6. Logout и вкладки

- `POST /api/auth/logout` — revoke на backend + clear cookies.
- `resetSessionCaches()` — без изменений (ADR-010).
- **BroadcastChannel** `sva-auth`: logout в одной вкладке → остальные делают `window.location.assign("/")` (шаг 11.4).

### 7. Access code / first login / admin

- `access-code-api.ts`, `first-login-view.tsx` — после активации кода вызывают **тот же** `POST /api/auth/login` flow или dedicated handler, который ставит те же cookies (не localStorage).
- Epic E01 не меняет контракт FastAPI — меняется только frontend storage.

### 8. CORS

- Browser **не** вызывает FastAPI напрямую для authorized routes (только через `/api/backend` proxy или публичные GET без auth).
- Публичные: `GET /catalog`, `GET /faq` — можно оставить прямой `NEXT_PUBLIC_API_URL` без cookie.
- Authorized: **только** same-origin proxy с cookie.

### 9. Feature flag и откат

| Env | Значение |
|-----|----------|
| `SVA_AUTH_COOKIE_V2=1` | Новая схема (default после 11.4) |
| `SVA_AUTH_COOKIE_V2=0` | Emergency: старый localStorage (только dev, удалить до prod) |

Откат prod: выключить флаг + redeploy frontend; backend без изменений.

### 10. OpenAPI / backend

- **Breaking change API v1 — нет.** FastAPI по-прежнему отдаёт JSON tokens.
- BFF не документируется в `openapi_sva_v1.yaml` (внутренний контур Next).
- Опционально: ADR-sync в `08_frontend_nextjs_architecture.md` после 11.5.

## Consequences

### Positive

- JWT недоступен из JavaScript — закрыт главный XSS-вектор кражи сессии.
- Middleware и API используют один источник (`sva_at`).
- Готовность к SSR: server `cookies().get("sva_at")` для prefetch authorized data.

### Negative / trade-offs

- Дополнительный hop: browser → Next proxy → FastAPI (+1–5 ms LAN).
- Catch-all proxy нужно аккуратно ограничить (только `/api/v1/*`, запрет open proxy).
- Dev: два порта (3000 + 8000) — proxy обязателен для authorized calls.
- Прямые вызовы `fetch(NEXT_PUBLIC_API_URL + ...)` с Bearer в profile code — рефактор в 11.4.

### Security controls (11.4+)

- Proxy: allowlist path prefix `/api/v1/`, strip hop-by-hop headers.
- Rate limit login — backend (roadmap 11.6+).
- CSRF: `SameSite=Lax/Strict` + same-origin POST для Route Handlers.

## Implementation checklist

| ID | Задача | Шаг |
|----|--------|-----|
| R1 | ADR-011 approved 👤 | 11.3 |
| R2 | Route Handlers login/refresh/logout/me | 11.4 |
| R3 | Catch-all `/api/backend/[...path]` proxy | 11.4 |
| R4 | Удалить localStorage tokens | 11.4 |
| R5 | session-refresh → `/api/auth/refresh` | 11.4 |
| R6 | middleware → `sva_at` | 11.4 |
| R7 | access-code / first-login на BFF | 11.4 |
| R8 | E2E + 👤 11.5 | 11.5 |
| R9 | cookie_policy.md: localStorage → HttpOnly | 11.5 |

## Alternatives considered

| Вариант | Почему не выбран |
|---------|------------------|
| Оставить localStorage | XSS; отклонено владельцем |
| FastAPI Set-Cookie | Cross-origin, CORS credentials, дубли доменов |
| Session ID + server store | Больше инфраструктуры; JWT + refresh уже есть |
| NextAuth / Auth.js | Лишняя зависимость; свой JWT flow уже работает |

## References

- `development-plan/phases/phase-11-architecture-hardening.md` §11.3–11.4
- `documentation/02_architecture/ADR-010_data_cache_policy.md`
- `documentation/04_operations/09_security_standards.md`
- Next.js Authentication Guide (HttpOnly cookies)
- WorkOS / Authgear 2025–2026: не хранить JWT в localStorage

## Approval

| Роль | Имя | Дата | Решение |
|------|-----|------|---------|
| Product Owner | PO | 2026-06-10 | Approved (закрытие 11.3) |
