# Матрица переходов статусов заказа (v1)

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (§5.3, §6.3, §7)
- `documentation/01_business/02_requirements_moscow.md` (Must: слот доставки, 1С master после отправки)
- `project/database/scripts/Script-3.sql` (черновик CHECK; канон для фазы 2)
- `integration/1c/epf/СинхронизацияСPostgreSQL/Ext/ObjectModule.bsl` (`ДопустимыйСтатусДляСоздания`)

## SyncWithMaster

- Согласовано с master §5.3 (сквозной поток) и ADR-002 (приоритет 1С после `sent_to_manager`).
- При расхождении — сначала правка master, затем этот файл и OpenAPI.

---

## 1. Справочник статусов

| Код | Отображение (RU) | Описание | `order_type` |
|-----|------------------|----------|--------------|
| `draft` | Черновик | Заказ создан на web, ещё не отправлен в 1С | `regular`, `preorder` |
| `sent_to_manager` | Отправлен менеджеру | Подтверждён клиентом, ожидает обработки в 1С | `regular` |
| `preorder` | Предзаказ | Бронь «цветов в пути», ожидает поставку / согласование в 1С | `preorder` |
| `approved` | Согласован | Менеджер в 1С подтвердил заказ | оба |
| `rejected` | Отклонён | Менеджер отклонил или заказ не принят | оба |
| `in_production` | В производстве | Сборка / подготовка к отгрузке | оба |
| `shipped` | Отгружен | Передан в доставку / отгрузку | оба |
| `completed` | Выполнен | Закрыт успешно | оба |
| `canceled` | Отменён | Отменён (клиент или менеджер по регламенту) | оба |

> **Разведение regular / preorder:** поле `orders.order_type` задаёт бизнес-ветку; статус `preorder` используется только при `order_type = preorder`. Обычный заказ после checkout получает `sent_to_manager`, не `preorder`.

---

## 2. Источники изменений (master после отправки)

| Фаза заказа | Master статуса | Канал |
|-------------|----------------|-------|
| До выхода в 1С (`draft`) | **Web** | `POST /api/v1/orders`, `PATCH /api/v1/orders/{id}/status` (роли buyer/manager по политике) |
| После `sent_to_manager` / `preorder` (файл в `outgoing` или sync) | **1С:УНФ** | EPF → `POST /api/v1/sync/orders/response` |
| Ручная коррекция оператором | **1С** (первично) | тот же sync-response; web UI только отображает |

**Правило v1:** после первого успешного экспорта в 1С (`sent_to_manager` или `preorder`) web **не** понижает статус (downgrade) через `PATCH`. Любое изменение статуса и состава для клиента — через ответ 1С (`changes[]`).

---

## 3. Допустимые переходы

### 3.1 Web (клиент / до отправки в 1С)

| From | To | Кто | Как |
|------|-----|-----|-----|
| `draft` | `sent_to_manager` | Buyer, Decorator, BusinessOwner | Checkout regular: `PATCH` или `POST` с финальным статусом |
| `draft` | `preorder` | Buyer, Decorator, BusinessOwner | Checkout preorder (`order_type=preorder`) |
| `draft` | `canceled` | Buyer, Decorator, BusinessOwner | Отмена черновика |

### 3.2 Web (менеджер web-контура, до lock)

| From | To | Кто | Как |
|------|-----|-----|-----|
| `draft` | `sent_to_manager` | SalesManager, Admin | `PATCH /status` |
| `draft` | `preorder` | SalesManager, Admin | `PATCH /status` + `order_type=preorder` |
| `draft` | `canceled` | SalesManager, Admin | `PATCH /status` |

### 3.3 1С → Web (sync response)

Применяется `POST /api/v1/sync/orders/response` (IntegrationOperator, Admin). EPF as-is при создании документа возвращает `approved` (regular) или сохраняет `preorder`.

| From | To | Условие |
|------|-----|---------|
| `sent_to_manager` | `approved` | Документ создан в УНФ, менеджер согласовал |
| `sent_to_manager` | `rejected` | Отказ |
| `preorder` | `preorder` | Ожидание поставки (без смены этапа) |
| `preorder` | `approved` | Подтверждение предзаказа |
| `approved` | `in_production` | Запуск производства |
| `approved` | `rejected` | Отказ после согласования (редко, по регламенту) |
| `in_production` | `shipped` | Отгрузка |
| `shipped` | `completed` | Закрытие |
| `approved`, `in_production`, `preorder` | `canceled` | Отмена по регламенту 1С |
| любой не-terminal | `rejected` | Отказ на текущем этапе |

Terminal-статусы: `completed`, `canceled`, `rejected` (дальнейшие переходы только через админ-процедуру вне MVP).

### 3.4 EPF: допустимый вход при импорте из `outgoing`

| Статус в JSON | Действие EPF |
|---------------|--------------|
| `sent_to_manager` | Создать `ЗаказПокупателя`, ответ `approved` |
| `preorder` | Создать `ЗаказПокупателя`, ответ `preorder` |
| иные | Ошибка: «Недопустимый статус заказа для загрузки в 1С» |

---

## 4. Запрещённые переходы

| From | To | Причина | HTTP | `error_code` | `subcode` |
|------|-----|---------|------|--------------|-----------|
| `sent_to_manager` | `draft` | 1С master | 409 | `ORDER_STATUS_CONFLICT` | `ONEC_AUTHORITATIVE_AFTER_SENT` |
| `preorder` | `draft` | 1С master | 409 | `ORDER_STATUS_CONFLICT` | `ONEC_AUTHORITATIVE_AFTER_SENT` |
| `approved` | `draft` | Downgrade | 409 | `ORDER_STATUS_CONFLICT` | `ONEC_AUTHORITATIVE_AFTER_SENT` |
| `*` (после lock) | любой «ниже» по воронке | Downgrade без сценария | 409 | `ORDER_STATUS_CONFLICT` | `ONEC_AUTHORITATIVE_AFTER_SENT` |
| `completed` | `*` | Terminal | 409 | `ORDER_STATUS_CONFLICT` | `TERMINAL_STATUS_LOCKED` |
| `canceled` | `*` | Terminal | 409 | `ORDER_STATUS_CONFLICT` | `TERMINAL_STATUS_LOCKED` |
| `rejected` | `approved` (без reopen) | Terminal | 409 | `ORDER_STATUS_CONFLICT` | `TERMINAL_STATUS_LOCKED` |
| `draft` | `approved` | Пропуск этапа | 422 | `VALIDATION_ERROR` | `STATUS_SKIP_NOT_ALLOWED` |
| `regular` + `preorder` status | — | Несовместимость типа | 422 | `VALIDATION_ERROR` | `ORDER_TYPE_STATUS_MISMATCH` |

**Lock-точка:** первый переход в `sent_to_manager` или `preorder` с последующей записью в `order_status_history` и постановкой в очередь `outgoing`.

---

## 5. Конфликт двух источников

1. Если web и 1С присылают разные статусы одновременно — побеждает **последний валидный** ответ 1С (`sync/orders/response`) с записью в `order_status_history`.
2. Web `PATCH` после lock отклоняется (409), кроме роли Admin с явным сценарием `manual_reopen` (post-MVP, не в v1).
3. Поле `changes[]` в `OrderSyncResponse` обязательно при изменении позиций; UI показывает diff клиенту.

---

## 6. Согласование с OpenAPI

Enum для полей `Order.status`, `OrderStatusUpdateRequest.status`, `OrderSyncResponse.status`:

`draft`, `sent_to_manager`, `preorder`, `approved`, `rejected`, `in_production`, `shipped`, `completed`, `canceled`

---

## AsIs

- Матрица v1 создана в рамках шага 1.3 development-plan.
- EPF поддерживает узкий вход: `sent_to_manager`, `preorder`.

## ToBe

- Автотесты переходов в backend (policy unit tests).
- Сценарий `manual_reopen` для Admin с отдельным audit.
- **Обязательная повторная сверка с EPF** при фазе 6 (шаги 6.4–6.5): фактические статусы в JSON `outgoing`/`incoming`, ответы `ОбработатьЗаказИзPostgreSQL`, расхождения — в `api_contract_conflict_log.md`.
