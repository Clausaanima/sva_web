# 08. Frontend Flutter Architecture (DEPRECATED)

> **Superseded by ADR-005** (2026-05-15). Актуальный документ: [`08_frontend_nextjs_architecture.md`](08_frontend_nextjs_architecture.md).  
> Код: `site/frontend/` (Next.js). Этот файл сохранён для истории решений.

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (раздел 10)
- `project/archive/docs-flutter/03_flutter_design_system.md`

## Architectural Choice

- Recommended state management: `Riverpod` (primary) with clear provider boundaries.
- Routing: declarative router with guarded routes.
- Feature-first module organization.

## Module Responsibilities

| Module | Responsibility | Inputs | Outputs |
|---|---|---|---|
| `catalog` | listing/filter/search | catalog API | add-to-cart actions |
| `cart` | cart state and price snapshots | catalog selections | order draft |
| `checkout` | order creation flow | cart + client scope | order submit command |
| `orders` | status timeline and history | orders API | UI status updates |
| `auth` | token lifecycle | login/refresh endpoints | session state |

## Suggested Structure

```
frontend/
  lib/
    core/
    features/
      catalog/
      cart/
      checkout/
      orders/
    shared/
```

## State Management Rules

- Global app state in scoped providers.
- Feature states isolated by module.
- Sync status polling handled by dedicated order-state service.

### State Ownership

- `sessionProvider`: auth + roles + client scope.
- `catalogProvider`: filter model + paged results.
- `cartProvider`: mutable cart state.
- `orderTimelineProvider`: order tracking and updates.

## Responsive and Performance

- Adaptive layouts for desktop/tablet/mobile.
- Caching policy for catalog and reference data.
- Placeholder/skeleton states for network latency.

## Offline and Cache Policy (approved)

- Mode: **limited offline**.
- Allowed offline: last successful catalog snapshot (read-only).
- Not allowed offline: order submit, status changes, account mutations.
- Cache TTL:
  - catalog read-through cache: 10 minutes
  - client profile cache: session-lifetime
  - order timeline cache: no offline write-through

## Testing Strategy

- Unit tests for formatters/mappers.
- Widget tests for critical screens.
- Integration tests for checkout/order status flow.

## Frontend UAT Scenarios

| UAT ID | Scenario | Steps | Expected Result |
|---|---|---|---|
| UAT-FE-01 | Catalog online | open catalog + apply filter | filtered results within SLA |
| UAT-FE-02 | Offline read-only catalog | disconnect network after initial load | cached catalog visible, submit disabled |
| UAT-FE-03 | Checkout validation | submit with missing required fields | inline validation with recovery hints |
| UAT-FE-04 | Status timeline | open order details | consistent status sequence with backend |

## AsIs

- Frontend architecture описана в master на уровне стандартов.
- Детальный Flutter module-level blueprint ранее отсутствовал.

## ToBe

- Утвердить final state management and routing stack.
- Добавить frontend architecture decision records.

## SyncWithMaster

- Соответствует разделу 10 из `documentation/02_architecture/SVA_web_master_documentation.md`.
