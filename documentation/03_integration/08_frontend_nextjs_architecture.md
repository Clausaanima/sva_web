# 08. Frontend Architecture (Next.js)

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (раздел 10)
- `documentation/02_architecture/ADR-005_nextjs_frontend.md`
- `documentation/07_style_guide/style-guide.md`
- `documentation/05_appendix/openapi_sva_v1.yaml`
- `site/frontend/`

## Stack (target — ADR-005)

| Layer | Choice | AsIs в `site/frontend/` |
|-------|--------|-------------------------|
| Framework | Next.js 15 (App Router) | установлен |
| Language | TypeScript (strict) | установлен |
| Styling | Tailwind CSS 4 + SVA tokens | установлен |
| Components | shadcn/ui + feature modules | частично (`components/ui`, `features/*`) |
| Server state | TanStack Query v5 | каталог, профиль, FAQ, заказы |
| Client state | Zustand | корзина (`stores/cart-store.ts`) |
| HTTP | `openapi-fetch` + `lib/api/client.ts` | типы: `npm run generate:api` (`openapi-typescript`) |
| Auth | JWT в localStorage + cookie | login, `useClientSession` для SSR-safe UI |

## Module map

| Route group | Responsibility | API domains |
|-------------|----------------|-------------|
| `/` (home) | Hero, категории, промо, FAQ-превью | `catalog`, `faq`, `meta/company` |
| `(auth)/login` | Вход | `auth` |
| `(auth)/register` | Заявка (Яндекс.Форма) | — (embed) |
| `(auth)/forgot-password` | Сброс через менеджера | `meta/company/managers` |
| `(auth)/auth-required` | Gate для гостя | — |
| `(shop)/catalog` | Список, фильтры, PDP in_stock | `catalog` (guest OK) |
| `(shop)/transit` | Предзаказ PLP | `catalog` (auth only) |
| `(shop)/cart`, `cart/in-stock`, `cart/transit` | Корзина по типу позиций | client store + `orders` |
| `(shop)/checkout` | Оформление (`scope=in_stock\|transit`) | `orders`, `clients` |
| `(shop)/faq` | FAQ / помощь | `faq` (public) |
| `(account)/orders` | История, раскрытие состава | `orders` |
| `(account)/profile` | Вкладки: сводка, данные, контрагенты, FAQ, менеджер | `users`, `faq` |

Навигация MVP: `src/config/navigation.ts` — 5 пунктов, включая **Помощь** (`/faq`).

## Repository layout

```
site/frontend/
  src/
    app/                 # App Router pages & layouts
    components/
      ui/                # shadcn primitives
      features/          # catalog, cart, orders, auth
    lib/
      api/               # generated + hand-written clients
      auth/              # session helpers
      utils/
    stores/              # Zustand
  public/
```

## Data fetching rules

1. **Server Components** — начальная загрузка каталога/статики где возможно (SEO, TTFB).
2. **Client Components** — интерактивные фильтры, корзина, формы.
3. TanStack Query `staleTime` для каталога: **10 min** (как в прежней offline-политике, без offline-write).
4. Mutations (заказ, профиль) — только online; optimistic UI только где idempotency-key поддержан API.

## Routing & guards

- Middleware `src/middleware.ts`: без сессии закрыты `transit`, `cart`, `checkout`, `orders`, `profile` → `/auth-required`.
- Публично: `/`, `/catalog`, `/faq`, auth-страницы. Каталог и PDP in_stock — для гостя.
- `GuestAwareNavLink`: корзина/профиль у гостя → gate (важно для bottom-nav на phone).
- 401 в API client → `/auth-required`. Role-based UI — JWT; финальная авторизация на API (RLS).

Спека: `documentation/06_page_descriptions/10_auth_and_guest_access_ux.md`.

## Design system binding

- Визуальные токены: `documentation/07_style_guide/style-guide.md` → `src/app/globals.css` (`:root` CSS variables).
- Референс-вёрстка: `documentation/07_style_guide/catalog-page.html`.
- Бренд-SVG: `site/resources/brand/` (копировать в `public/brand/` при сборке или symlink в dev).

## OpenAPI codegen

```bash
cd site/frontend && npm run generate:api
```

Источник: `documentation/05_appendix/openapi_sva_v1.yaml` → `src/lib/api/generated/schema.d.ts` (см. `openapi.codegen.json`).

Стандарты: `documentation/04_operations/13_development_standards.md`.

## Testing

| Level | Tool | Scope |
|-------|------|-------|
| Unit | Vitest | mappers, formatters, store logic |
| Component | React Testing Library | forms, cart |
| E2E | Playwright | checkout, order status (staging) |

## Performance targets (from master §10.5)

- LCP каталога ≤ 2.5 s (типичная сеть РФ).
- Code-splitting по route groups; `next/image` для product images.

## MVP scope cut (vs deprecated Flutter plan)

- **In MVP (реализовано):** catalog (guest read), transit catalog, cart, checkout, profile, orders + line items, FAQ, auth-flow (login/register/forgot/gate), feedback states, maintenance mode.
- **Post-MVP:** offline read-only catalog, PWA install prompt, CMS для FAQ.

Детальный реестр: `documentation/06_page_descriptions/08_implemented_mvp_features.md`.

## Supersedes

- `project/archive/docs-flutter/` (устаревший Flutter Web, только архив)

## AsIs

- Рабочие страницы каталога (в т.ч. для гостя), корзины, checkout, профиля, FAQ, заказов, auth-flow, `/maintenance`.
- TanStack Query + Zustand; JWT-сессия на клиенте.
- OpenAPI codegen (Orval) — не подключён; типы и клиенты вручную.

## ToBe

- Orval + первые экраны catalog/checkout.
- Middleware auth + env `NEXT_PUBLIC_API_URL`.

## SyncWithMaster

- Соответствует разделу 10 из `documentation/02_architecture/SVA_web_master_documentation.md` и ADR-005.
