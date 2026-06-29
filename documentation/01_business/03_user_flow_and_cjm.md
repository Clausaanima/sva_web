# 03. User Flow and Customer Journey Map

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (разделы 4, 10, 12)

## Primary User Flow (Buyer)

```mermaid
flowchart TD
    startUser[BuyerVisitsCatalog] --> filterItems[ApplyFilters]
    filterItems --> openCard[OpenProductCard]
    openCard --> addCart[AddToCart]
    addCart --> checkout[Checkout]
    checkout --> createOrder[OrderCreated]
    createOrder --> trackStatus[TrackOrderStatus]
```

## Preorder Flow

```mermaid
flowchart TD
    transitEntry[OpenTransitSection] --> selectItem[SelectTransitItem]
    selectItem --> preorderCheckout[SubmitPreorder]
    preorderCheckout --> statusPreorder[StatusPreorder]
```

## CJM (summary)

| Stage | Goal | Pain | Opportunity |
|---|---|---|---|
| Discover | Найти товар | Сложные фильтры | Упростить сортировку и теги |
| Evaluate | Сравнить позиции | Неочевидные сроки | Показать ETA и остатки |
| Order | Быстро оформить | Лишние поля | Сократить шаги checkout |
| Post-order | Понять статус | Неясные изменения | Timeline статусов + уведомления |

## Event Tracking Map

| Stage | Event | KPI Link |
|---|---|---|
| Discover | `catalog_viewed`, `filter_applied` | conversion |
| Evaluate | `product_opened` | conversion |
| Order | `checkout_started`, `order_submitted` | reorder speed, conversion |
| Post-order | `order_status_viewed` | retention/reorder |

## AsIs

- Ключевые сценарии заданы в master и operational документах.
- CJM в отдельном стандартизированном виде отсутствовал.

## ToBe

- Добавить event tracking map по этапам CJM.
- Привязать каждую стадию к KPI конверсии.

## SyncWithMaster

- Соответствует разделам 4, 10, 12 из `documentation/02_architecture/SVA_web_master_documentation.md`.
