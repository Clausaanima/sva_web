# ADR-010: Политика кэша данных (TanStack Query + сервер)

## Status

**Accepted** (2026-06-10) — фаза 11.1

## Context

- Frontend: TanStack Query v5 (`site/frontend`), default `staleTime` в `Providers` — 10 мин.
- Фактически в `lib/*/queries.ts` разброс TTL (каталог list 30 с, FAQ 10 мин, `me` 5 мин).
- Стандарты: `documentation/04_operations/13_development_standards.md` §4.6.
- Решение PO (2026-06-10): **остатки (stock) не кэшировать** на backend/Redis; на клиенте список каталога может иметь короткий `staleTime`, но не заменяет проверку при checkout.
- Фаза 11: последующие шаги — HttpOnly auth (11.3+), SSR prefetch (11.7+), Redis staging (11.10).

## Decision

### 1. Единый реестр TTL (клиент)

Все `staleTime` / `gcTime` для TanStack Query — только из:

`site/frontend/src/lib/query/cache-policy.ts`

Исключения: нет (мутации не задают staleTime).

### 2. Фабрика query keys

Все корневые ключи — `site/frontend/src/lib/query/query-keys.ts`.

Правила ключей:
- Первый сегмент — домен (`catalog`, `me`, `orders`, `faq`, …).
- Примитивы: `scope`, `page`, `pageSize`, `productId`, сериализованные `filters`.
- Запрещено: функции, `Date`, несериализуемые объекты в ключе.

### 3. Классы данных (A–G)

| Класс | Примеры SVA | Клиент (TanStack) | Backend HTTP / Redis (фаза 11+) |
|-------|-------------|-------------------|----------------------------------|
| **A** Статика | legal pages | default 10 мин | CDN / long cache |
| **B** Полустатика | FAQ, company stats, catalog facets | 10–30 мин stale | `public, max-age` + Redis (11.6, 11.10) |
| **C** Каталог list | `GET /catalog` | 5 мин stale, `keepPreviousData` | short TTL list guest only; **stock always fresh from DB** |
| **D** PDP | product, variants, images | 10 мин stale | product meta cache OK; stock no cache |
| **E** Профиль | `me`, clients, manager | 30–120 с stale | `private, no-store` |
| **F** Транзакции | checkout, create order | mutation retry 0 | no cache |
| **G** Заказы | list, detail | 15–60 с stale | `private, no-store` |

### 4. Значения TTL (клиент)

См. `CACHE_MS` в `cache-policy.ts` — синхронизировано с §4.6 стандартов:

| Сценарий | staleTime | gcTime | retry |
|----------|----------:|-------:|------:|
| Каталог list / filters / PDP | 5–10 мин | 30–60 мин | 1 |
| FAQ, stats, public managers | 10–30 мин | 60 мин | 1 |
| me, clients, manager, stats | 60 с | 10 мин | 1 |
| orders list / detail | 30 с | 10 мин | 1 |
| SSR prefetch (11.7+) | 60 с | 30 мин | 1 |
| Default (Providers) | 10 мин | 30 мин | 1 |

### 5. Инвалидация

- Login / logout: `resetSessionCaches()` — `me`, `clients`, `orders` (см. `session-cache.ts`).
- Profile mutation: `invalidateQueries` только `me` (+ `clients` при смене default).
- Order create: invalidate `orders` list; не глобальный `queryClient.clear()`.

### 6. SSR (подготовка)

- Отдельный `makeQueryClient()` на server request (шаг 11.7).
- Server prefetch использует те же `queryKeys` и `CACHE_MS.SSR_PREFETCH`.

## Consequences

### Positive

- Предсказуемое поведение refetch на всех экранах.
- Один файл для ревью TTL при изменении бизнес-правил sync (1С до 5 мин).
- Готовность к SSR hydration без рассинхрона ключей.

### Negative / trade-offs

- Профиль (`me`) staleTime снижен с 5 мин до 60 с — чаще фоновый refetch (корректнее для B2B).
- Каталог list staleTime повышен с 30 с до 5 мин — реже запросы; остатки на checkout всё равно проверяются API.

## Implementation checklist (11.1)

- [x] `cache-policy.ts`
- [x] `query-keys.ts`
- [x] Подключение во всех `lib/*/queries.ts` и `api.ts`
- [x] `Providers` использует `CACHE_MS.DEFAULT`
- [x] 11.2: refresh mutex, debounce search, canonical facets URL
- [ ] 11.6–11.10: server-side cache layers

## References

- `development-plan/phases/phase-11-architecture-hardening.md` §11.1
- `documentation/04_operations/13_development_standards.md` §4.6
- TanStack Query SSR: https://tanstack.com/query/latest/docs/framework/react/guides/ssr
