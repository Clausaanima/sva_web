# 03. Wireframes Screen Specification

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (разделы 4, 10)
- `integration/1c/epf/СинхронизацияСPostgreSQL/Forms/ОсновнаяФорма/Ext/Form.xml` (для операционного UI `1С`)

## Screen Inventory

1. Catalog page
2. Product card
3. Cart
4. Checkout
5. Orders history
6. Order status details
7. Transit flowers page
8. EPF operations page (`1С`)

## Wireframe Requirements per Screen

### Catalog
- Filters panel (desktop left / mobile modal)
- Product grid with price, stock, tags
- Quick add to cart

### Checkout
- Client selection
- Delivery fields
- Comment field
- Submit action with clear validation

### EPF Operations (`1С`)
- Directory settings
- API connectivity controls
- Queue processing controls
- Logs table (upload/download/error)

## Screen-to-UseCase Mapping

| Screen | Use Cases | Expected Result |
|---|---|---|
| Catalog | UC-01, UC-02 | item discoverability with clear stock/price |
| Checkout | UC-01, UC-02 | successful order submit with valid fields |
| Orders history/status | UC-04 | status timeline matches backend |
| EPF Operations | UC-03, UC-05 | operator can run sync and recover errors |

## AsIs

- Экранный состав и базовые UX правила определены в master.
- В проекте есть детальная спецификация формы EPF для `1С`.

## ToBe

- Подготовить low-fidelity и high-fidelity wireframes в Figma.
- Привязать каждый экран к use cases и тест-кейсам.

## SyncWithMaster

- Соответствует разделам 4, 10 из `documentation/02_architecture/SVA_web_master_documentation.md`.
