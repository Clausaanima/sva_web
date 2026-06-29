# 02. User Stories and Use Cases

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (разделы 4, 7, 12, 15)
- `documentation/05_appendix/user_stories_full.md` (подробное приложение)

## User Stories (core)

### Buyer Stories
- Как оптовый клиент, я хочу фильтровать каталог по категории/тегам, чтобы быстро найти нужные позиции.
- Как клиент, я хочу видеть актуальные остатки и цену, чтобы принять решение без звонка менеджеру.
- Как клиент, я хочу видеть качественные фото, чтобы принимать решения полагаясь на понятный визуал.
- Как клиент, я хочу  ииметь выбор на какого контрагента оформить заказ (физ.лицо или ИП/ЮЛ).
- Как клиент, я хочу понимать ответы на все волнующие вопросы, независио от занятости менеджера.
- Как клиент, я хочу оформить предзаказ, чтобы получить товар из «цветов в пути».
- Как клиент, я хочу видеть статус заказа, чтобы понимать этап обработки.

### Sales Manager Stories
- Как менеджер, я хочу получать заказы из web в `1С`, чтобы не вводить данные вручную.
- Как менеджер, я хочу видеть ошибочные файлы и причину ошибки, чтобы оперативно исправлять.

### Admin/Operator Stories
- Как оператор интеграции, я хочу запускать full/delta sync вручную, чтобы быстро восстанавливать консистентность.
- Как администратор, я хочу иметь журналы и трассировку запросов, чтобы расследовать инциденты.

## Use Cases (selected)

| UC | Actor | Trigger | Expected Result |
|---|---|---|---|
| UC-01 Catalog order | Buyer | Add to cart + checkout | Order created with `draft/sent_to_manager` |
| UC-02 Preorder flow | Buyer | Item in transit selected | Order marked as `preorder` |
| UC-03 1C import | EPF | New JSON in outgoing | Document `ЗаказПокупателя` created |
| UC-04 Response sync | API | New JSON in incoming | Order status and history updated |
| UC-05 Error recovery | Operator | File in `error` | Cause identified and replay executed |

## Traceability Matrix (story -> use case -> endpoint -> test)

| Story ID | Use Case | Endpoint/Interface | Test/UAT |
|---|---|---|---|
| ST-BUY-01 | UC-01 Catalog order | `GET /api/v1/catalog`, `POST /api/v1/orders` | UAT-01, smoke catalog/order |
| ST-BUY-02 | UC-02 Preorder flow | `GET /api/v1/catalog/transit`, `POST /api/v1/orders` | UAT-02 |
| ST-MGR-01 | UC-03 1C import | queue outgoing -> EPF import | UAT-03 |
| ST-OPS-01 | UC-05 Error recovery | `error` queue replay | UAT-04 |
| ST-AUD-01 | audit investigation | `sync_logs` + audit views | UAT-05 |

## AsIs

- Основные сценарии и статусная логика зафиксированы в master и operational карте.
- Не было единого файла с user stories/use cases по ролям.

## ToBe

- Привязать каждую user story к тест-кейсу и acceptance criterion.
- Добавить story points/priority и release mapping.

## SyncWithMaster

- Соответствует разделам 4, 7, 12, 15 из `documentation/02_architecture/SVA_web_master_documentation.md`.
