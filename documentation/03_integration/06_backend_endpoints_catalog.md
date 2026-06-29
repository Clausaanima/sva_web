# 06. Backend Endpoints Catalog

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (раздел 8)
- `documentation/02_architecture/SVA_web_master_documentation.md`
- `documentation/05_appendix/openapi_sva_v1.yaml`

## API Conventions

- Base path: `/api/v1`
- Content type: `application/json`
- Required headers: `Authorization`, `X-Request-ID`
- Optional headers: `X-API-Version`, `Idempotency-Key` (write operations)
- Versioning: hybrid (`/api/v1` + `X-API-Version`)

## Endpoint-by-Endpoint Contract Matrix

| Endpoint | Purpose | Roles | Idempotency | Retry | Audit |
|---|---|---|---|---|---|
| `POST /api/v1/auth/login` | Obtain tokens | All | N/A | client retry allowed | security |
| `POST /api/v1/auth/refresh` | Rotate access token | All | N/A | client retry allowed | security |
| `POST /api/v1/auth/access-code/preview` | Validate B2B access code (public) | Anonymous | N/A | rate-limited | security |
| `POST /api/v1/auth/access-code/activate` | Set password via code; issue tokens | Anonymous | N/A | no retry on success | security |
| `GET /api/v1/admin/users` | List B2B users | SvaStaff | N/A | safe retry | admin audit |
| `POST /api/v1/admin/users` | Create B2B user + optional code | SvaStaff | N/A | no | admin audit |
| `GET /api/v1/admin/users/{id}` | User card + clients + invite | SvaStaff | N/A | safe retry | admin audit |
| `PATCH /api/v1/admin/users/{id}` | Update profile / approval | SvaStaff | N/A | safe retry | admin audit |
| `POST /api/v1/admin/users/{id}/clients` | Link counterparty from 1C sync | SvaStaff | N/A | safe retry | admin audit |
| `DELETE /api/v1/admin/users/{id}/clients/{cid}` | Unlink counterparty | SvaStaff | N/A | safe retry | admin audit |
| `POST /api/v1/admin/users/{id}/access-code` | Issue `SVFA-…` code | SvaStaff | N/A | no | admin audit |
| `POST /api/v1/admin/users/{id}/reset-password` | Revoke sessions + new code | SvaStaff | N/A | no | admin audit |
| `GET /api/v1/admin/clients/search` | Search clients for linking | SvaStaff | N/A | safe retry | access log |
| `GET /api/v1/admin/message-templates` | Template list for client messages | SvaStaff | N/A | safe retry | none |
| `POST /api/v1/admin/message-templates/preview` | Render message with variables | SvaStaff | N/A | safe retry | none |
| `GET /api/v1/me` | Current user profile | All (authenticated) | N/A | safe retry | access log |
| `PATCH /api/v1/me` | Update profile (`full_name`, `email`, `phone`) | All (authenticated) | N/A | safe retry | access log |
| `GET /api/v1/me/stats` | Purchase dashboard (totals, top products) | All (authenticated) | N/A | safe retry | access log |
| `GET /api/v1/me/manager` | Default manager contact for user | All (authenticated) | N/A | safe retry | access log |
| `GET /api/v1/clients` | Clients available for user | Buyer, Decorator, BusinessOwner, SalesManager | N/A | safe retry | access log |
| `PATCH /api/v1/clients/{client_id}/default` | Set default counterparty for checkout | All (authenticated) | N/A | safe retry | access log |
| `GET /api/v1/faq` | FAQ grouped by category (public read) | Anonymous + all roles | N/A | safe retry | none |
| `GET /api/v1/meta/company/stats` | Public KPI snapshot for home page | Anonymous + all roles | N/A | safe retry | none |
| `GET /api/v1/meta/company/managers` | Active managers (name, phone, email) for forgot-password / leads | Anonymous + all roles | N/A | safe retry | none |
| `GET /api/v1/catalog` | Catalog listing | Buyer, Decorator, BusinessOwner, SalesManager | N/A | safe retry | access log |
| `GET /api/v1/catalog/{product_id}` | Product details | Buyer, Decorator, BusinessOwner, SalesManager | N/A | safe retry | access log |
| `GET /api/v1/catalog/transit` | Flowers in transit (preorder) | Buyer, Decorator, BusinessOwner | N/A | safe retry | access log |
| `GET /api/v1/orders` | Orders list for current user | Buyer, Decorator, BusinessOwner, SalesManager | N/A | safe retry | business |
| `POST /api/v1/orders` | Create order | Buyer, Decorator, BusinessOwner | required | retry with same key | business+security |
| `GET /api/v1/orders/{order_id}` | Order details incl. `items[]` line composition | Buyer, Decorator, BusinessOwner, SalesManager | N/A | safe retry | business |
| `GET /api/v1/orders/{order_id}/manager-contact` | Get manager messenger links for approval dialog | Buyer, Decorator, BusinessOwner | N/A | safe retry | mandatory |
| `PATCH /api/v1/orders/{order_id}/status` | Update status | SalesManager, IntegrationOperator, Admin | required | retry with same key | mandatory |
| `POST /api/v1/sync/catalog` | Ingest full/delta package | IntegrationOperator, Admin | required (package hash) | bounded server retry | sync audit |
| `POST /api/v1/sync/orders/response` | Accept 1C response | IntegrationOperator, Admin | required (order ref) | bounded server retry | sync audit |
| `POST /api/v1/sync/ping` | API health check | IntegrationOperator, Admin | N/A | safe retry | ops |

> **Корзина (MVP):** состояние корзины хранится на клиенте (Zustand); отдельного `POST /cart` в v1 нет — оформление через `POST /api/v1/orders` с массивом `items`.

> **`GET /api/v1/sync/orders/outgoing`:** не входит в OpenAPI v1.0 — выгрузка заказов в 1С через файловые очереди (`contract_v1.md`, шаг 1.4). HTTP-эндпоинт — опционально для post-MVP без файлового слоя.

## Error Contract (extended semantics)

```json
{
  "request_id": "uuid",
  "error_code": "VALIDATION_ERROR",
  "subcode": "ONEC_AUTHORITATIVE_AFTER_SENT",
  "message": "Human-readable message",
  "recovery_hint": "What user or system should do next",
  "details": {}
}
```

## Canonical Error Codes

| error_code | subcode example | HTTP | Meaning |
|---|---|---|---|
| `VALIDATION_ERROR` | `PAYLOAD_SCHEMA_MISMATCH` | 400/422 | Invalid request data |
| `AUTH_ERROR` | `TOKEN_EXPIRED` | 401 | Authentication failed |
| `FORBIDDEN` | `ROLE_SCOPE_DENIED` | 403 | Insufficient permissions |
| `NOT_FOUND` | `ORDER_NOT_FOUND` | 404 | Entity missing |
| `ORDER_STATUS_CONFLICT` | `ONEC_AUTHORITATIVE_AFTER_SENT` | 409 | Forbidden status transition |
| `RATE_LIMITED` | `THROTTLE_EXCEEDED` | 429 | Too many requests |
| `SYNC_ERROR` | `ONEC_MAPPING_FAILED` | 422 | Integration processing issue |
| `INTERNAL_ERROR` | `UNEXPECTED_FAILURE` | 500 | Unhandled server error |

## Endpoint Examples

### `POST /api/v1/orders`

Request:
```json
{
  "client_id": "b0ce7665-4c95-494f-9e72-ea6d9838ad70",
  "delivery_date": "2026-04-20",
  "delivery_slot": "first_half",
  "comment": "Deliver before Friday",
  "items": [
    {
      "link_id": "b4cb4cbf-e4a8-4af1-83cc-70f520812f78",
      "quantity": 10,
      "price_rub": 155.0
    }
  ]
}
```

Response `201`:
```json
{
  "id": "9f4b7bcc-f41c-4ee4-9ca3-c2cfaaf4a461",
  "status": "draft",
  "order_type": "regular",
  "final_amount_rub": 1550.0,
  "manager_contact": {
    "manager_name": "Иван Петров",
    "telegram_url": "https://t.me/example",
    "whatsapp_url": "https://wa.me/79990000000"
  }
}
```

### `GET /api/v1/orders/{order_id}/manager-contact`

Response `200`:
```json
{
  "order_id": "9f4b7bcc-f41c-4ee4-9ca3-c2cfaaf4a461",
  "manager_name": "Иван Петров",
  "telegram_url": "https://t.me/example",
  "whatsapp_url": "https://wa.me/79990000000",
  "phone": "+7 999 000 00 00"
}
```

### `PATCH /api/v1/orders/{order_id}/status` conflict example

Response `409`:
```json
{
  "request_id": "6c8f6dc2-07c1-4cbf-a174-f83823b1f506",
  "error_code": "ORDER_STATUS_CONFLICT",
  "subcode": "ONEC_AUTHORITATIVE_AFTER_SENT",
  "message": "Web status downgrade is not allowed after sent_to_manager",
  "recovery_hint": "Use manager workflow in 1C or create manual review task"
}
```

### Client change-notification payload (from 1C change to web)

```json
{
  "order_id": "9f4b7bcc-f41c-4ee4-9ca3-c2cfaaf4a461",
  "status": "approved",
  "changes": [
    {
      "type": "item_canceled",
      "item_name": "Роза красная 60см",
      "reason": "Нет в наличии"
    }
  ],
  "manager_comment": "Предложили замену в чате"
}
```

## AsIs

- Эндпоинты и контрактный подход зафиксированы как требования в master.

## ToBe

- Полная реализация и автогенерация swagger из OpenAPI source.
- Consumer-driven contract testing.
- Maintain explicit diff with `documentation/05_appendix/api_contract_conflict_log.md`.

## SyncWithMaster

- Соответствует разделу 8 из `documentation/02_architecture/SVA_web_master_documentation.md`.
