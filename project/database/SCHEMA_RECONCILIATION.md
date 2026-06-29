# Сверка схемы ERD ↔ DBML ↔ SQL-черновики

**Шаг development-plan:** 2.1  
**Дата:** 2026-05-15  
**Канон:** `documentation/02_architecture/05_database_erd_and_schema.md` + `documentation/05_appendix/dbdiagram_schema.dbml`  
**Черновики:** `project/database/scripts/Script-1.sql` … `Script-4.sql` (не prod-миграции)

## Итог

| Проверка | Результат |
|----------|-----------|
| Сущности master §6 | Все домены покрыты Script-1…4; DBML дополнен критичными таблицами |
| `delivery_date` + `delivery_slot` в orders | **В DBML и ERD**; **отсутствуют в Script-3** → правка в миграции 2.2 |
| `manager_contact_snapshot` | **В DBML и ERD**; **отсутствует в Script-3** → миграция 2.2 |
| `external_id_1c` на orders/clients/products | Согласовано |
| `product_transit` | Script-3 + DBML |
| `order_status_history.details_json` | DBML + ERD; Script-3 только `comment` → миграция 2.2 |
| Корзина `carts` | Script-4 есть; MVP — client-side (contract_v1); таблица **optional R2** |

## Расхождения по файлам

| ID | Область | DBML (канон) | Script-N | Решение |
|----|---------|--------------|----------|---------|
| SCH-01 | orders.delivery_date, delivery_slot | есть | Script-3: нет (есть planned_shipment_date) | Миграция 2.2; Script-3 устарел для orders |
| SCH-02 | orders.manager_contact_snapshot | jsonb | нет | Миграция 2.2 |
| SCH-03 | order_status_history | status + details_json | status + comment | Миграция 2.2 добавит details_json |
| SCH-04 | sync_logs.request_id | uuid NOT NULL | Script-4: нет | Миграция 2.2 |
| SCH-05 | order_status_history | old_status optional | только status | Сохранить status; old_status в миграции |
| SCH-06 | carts / cart_items | не в каноне MVP | Script-4 | Не включать в начальную миграцию R1 |
| SCH-07 | managers, user_manager_links | ERD/master | Script-1 | Включить в миграцию 2.2 из Script-1 |
| SCH-08 | product_characteristic_links | Script-2 | DBML ref only | Полная схема из Script-2 в миграции |

## Покрытие сущностей master §6

| Сущность | ERD | DBML | Scripts |
|----------|-----|------|---------|
| users, clients, user_client_links | ✓ | ✓ | Script-1 |
| managers, user_manager_links | ✓ | managers ✓ | Script-1 |
| products, categories, characteristics, links | ✓ | частично | Script-2 |
| product_prices, product_stocks, product_images | ✓ | ✓ | Script-2 |
| product_transit | ✓ | ✓ | Script-3 |
| orders, order_items, order_status_history | ✓ | ✓ | Script-3 |
| banners, promotions, faq, client_surveys | ✓ | — | Script-4 |
| sync_logs | ✓ | ✓ | Script-4 |
| mv_catalog, mv_transit_flowers | ERD | — | Script-2 views |

## Согласование с OpenAPI / контрактом v1

| Поле API | Колонка БД (канон) |
|----------|-------------------|
| CreateOrderRequest.delivery_date | orders.delivery_date |
| CreateOrderRequest.delivery_slot | orders.delivery_slot |
| Order.manager_contact | orders.manager_contact_snapshot |
| OrderSyncResponse.changes | order_status_history.details_json |

## Следующий шаг

**2.2** — начальная миграция Alembic из **DBML + ERD**, не копированием Script-3 без SCH-01…05.
