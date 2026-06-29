# 05. Database ERD and Schema Specification

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (раздел 6)
- `documentation/05_appendix/dbdiagram_schema.dbml`

## Core Domains

- Identity and access: `users`, `clients`, `user_client_links`
- Catalog: `products`, `categories`, `characteristics`, links/images/tags
- Pricing and stock: `product_prices`, `product_stocks`, `product_transit`
- Orders: `orders`, `order_items`, `order_status_history`
- Service data: `sync_logs`, `client_surveys`, `banners`, `promotions`, `faq` (миграция `20260520_0007`)

## Entity Contract Table (implementation-ready)

| Entity | Primary Key | Integration Key | Owner System | Critical Constraints |
|---|---|---|---|---|
| `clients` | `id (uuid)` | `external_id_1c` | 1C | unique `external_id_1c`, active flag |
| `products` | `id (uuid)` | `external_id_1c` | 1C | unique `external_id_1c`, category FK |
| `product_prices` | `id (uuid)` | link via `link_id` | 1C | non-negative price, price_type scoped |
| `product_stocks` | `id (uuid)` | link via `link_id` | 1C | non-negative stock |
| `orders` | `id (uuid)` | `external_id_1c` (post-sync) | web pre-sync / 1C post-sync | valid status transition only; delivery slot required before submit |
| `order_items` | `id (uuid)` | `order_id + link_id` | web | quantity > 0, price snapshot |
| `order_status_history` | `id (uuid)` | `order_id + changed_at` | web | immutable history rows |
| `sync_logs` | `id (uuid)` | request/trace IDs | shared | level enum + timestamp |
| `faq` | `id (uuid)` | n/a (web CMS post-MVP) | web/ops | `category`, `sort_order`, `is_active`; public read via API |

## Order Delivery and Communication Fields

For `orders` entity, implementation-ready minimum:

| Field | Type | Rule |
|---|---|---|
| `delivery_date` | `date` | required before sending to manager |
| `delivery_slot` | `text` enum `first_half|second_half` | required before sending to manager |
| `manager_contact_snapshot` | `jsonb` | stores messenger links shown to client at submit time |
| `payment_dialog_required` | `boolean` | default `true` for R1 |

For change notifications:

| Field/Entity | Rule |
|---|---|
| `order_status_history.details_json` (or dedicated event table) | must include changed positions and manager comment for client notification |

## Mandatory Schema Rules

- UUID primary keys for domain entities.
- `external_id_1c` unique where entity is synced from `1С`.
- Foreign key integrity for order-item and product-link domains.
- Indexing for hot filters and status queries.

## Indexing Guidance

- `orders(status, created_at)`
- `orders(external_id_1c)`
- `products(category_id, updated_at)`
- `product_prices(link_id, price_type)`
- `sync_logs(created_at, level)`
- `faq(is_active, category, sort_order)`

## Materialized Views

| View | Purpose | Refresh Strategy | Consumer |
|---|---|---|---|
| `mv_catalog` | fast catalog listing/filtering | scheduled + on-demand after full sync | web catalog |
| `mv_transit_flowers` | preorder transit listing | scheduled after stock/transit sync | preorder UX |

## Status Consistency Rules

1. `orders.status` update must always append `order_status_history`.
2. After `sent_to_manager`, only trusted `1С` transitions are auto-applied.
3. Rejected transition must be logged to `sync_logs` with error level.

## AsIs

- Подробный словарь таблиц и технические правила уже зафиксированы в `database_spec.md`.

## ToBe

- Добавить формальный data dictionary в формате generated docs.
- Внедрить schema drift checks между миграциями и production.
- Add automated invariant tests (status history, non-negative quantities/prices).

## SyncWithMaster

- Соответствует разделу 6 из `documentation/02_architecture/SVA_web_master_documentation.md`.
