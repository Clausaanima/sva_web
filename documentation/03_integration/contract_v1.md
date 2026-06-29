# Контракт интеграции SVA Web v1.0

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (§7, §8)
- `documentation/05_appendix/openapi_sva_v1.yaml`
- `documentation/03_integration/status_transition_matrix.md`
- `integration/1c/epf/СинхронизацияСPostgreSQL/`

## Версия

| Поле | Значение |
|------|----------|
| Версия контракта | `v1.0` |
| OpenAPI | `1.0.0` (frozen R1) |
| Дата freeze | `2026-05-15` |
| Change-control | breaking → MAJOR + запись в `01_change_log.md` |

### Sign-off R1

| Роль | Артефакт проверен | Статус | Дата |
|------|-------------------|--------|------|
| Product Owner | пакет v1 целиком | **approved** | 2026-05-15 |
| Backend Lead | `openapi_sva_v1.yaml`, `06_backend_endpoints_catalog.md` | technical OK | 2026-05-15 |
| 1C / Integration Lead | `contract_v1.md` §1, `status_transition_matrix.md` | technical OK | 2026-05-15 |
| Integration Lead | `api_contract_conflict_log.md` (0 open Critical/Major) | technical OK | 2026-05-15 |

Связанные артефакты freeze: `status_transition_matrix.md`, `release_checklist.md`, `api_contract_conflict_log.md`.

## SyncWithMaster

- При изменении breaking — новая major-версия и запись в `documentation/01_business/01_change_log.md`.

---

## 1. Файловый обмен (очереди EPF)

### 1.1 Роли каталогов

Базовый путь задаётся в настройках EPF (`БазовыйКаталог`). Канонические имена — как в EPF as-is:

| Каталог | Направление | Назначение |
|---------|-------------|------------|
| `outgoing/` | web/API → 1С (EPF читает) | Очередь заказов на импорт в УНФ |
| `incoming/` | 1С (EPF) → web/API | Ответы `response_*.json` после обработки |
| `processed/` | архив | Успешно обработанные файлы из `outgoing/` |
| `error/` | архив | Файлы из `outgoing/` с ошибкой обработки |
| `to_postgresql/` | 1С → web | Пакеты каталога (`full_sync_*`, `delta_sync_*`) |

> В обзорных документах «вход для обработчика» может называться `in`; в реализации EPF и v1-контракте это каталог **`outgoing/`**.

### 1.2 Именование файлов

| Тип | Шаблон | Пример | Кто пишет |
|-----|--------|--------|-----------|
| Заказ (web) | `order_{order_id}_{yyyyMMddHHmmss}.json` | `order_9f4b7bcc-..._20260515143000.json` | Backend / API |
| Ответ EPF | `response_{yyyyMMddHHmmss}_{исходное_имя}` | `response_20260515143100_order_....json` | EPF |
| Full sync | `full_sync_{yyyyMMddHHmmss}.json` | `full_sync_20260515120000.json` | EPF |
| Delta sync | `delta_sync_{yyyyMMddHHmmss}.json` | `delta_sync_20260515120500.json` | EPF |
| Тест EPF | `test_order_{yyyyMMddHHmmss}.json` | только dev | EPF (кнопка формы) |

Правила:

- Расширение только `.json`.
- Символы в имени: латиница, цифры, `_`, `-` (UUID).
- Один заказ — один файл; повторная отправка = новый файл с новым timestamp (идемпотентность — фаза 6.2).

### 1.3 Кодировка и запись

- **Кодировка:** UTF-8 без BOM (`КодировкаТекста.UTF8` в EPF).
- **Формат:** один JSON-объект на файл, pretty-print не обязателен.
- **Атомарность записи (to-be для backend):** запись во временный файл `*.tmp` в целевом каталоге, затем rename в финальное имя.
- **Атомарность переноса (EPF as-is):** `ПереместитьФайлБезопасно` — запись копии в `processed/` или `error/`, удаление исходника из `outgoing/`.

### 1.4 Жизненный цикл файла заказа

```mermaid
flowchart LR
  web[Backend writes outgoing] --> epf[EPF reads outgoing]
  epf -->|OK| proc[processed/]
  epf -->|OK| inc[incoming/ response_*]
  epf -->|FAIL| err[error/]
  epf -->|FAIL| incE[incoming/ response_* status error]
  inc --> api[API ingests incoming]
```

1. Backend кладёт JSON в `outgoing/`.
2. Оператор/регламент запускает `ОбработатьВходящуюОчередь`.
3. При успехе: ответ в `incoming/`, исходник в `processed/`.
4. При ошибке: ответ с `status=error` в `incoming/`, исходник в `error/`.
5. Backend или сервис забирает `incoming/response_*.json` → `POST /api/v1/sync/orders/response` (или прямое обновление БД на стенде).

### 1.5 Payload заказа в `outgoing/` (минимум v1)

```json
{
  "id": "uuid",
  "request_id": "uuid",
  "status": "sent_to_manager",
  "order_type": "regular",
  "client_id": "uuid",
  "client_name": "string",
  "client_inn": "string",
  "delivery_date": "2026-04-20",
  "delivery_slot": "first_half",
  "comment": "string",
  "items": [
    {
      "link_id": "uuid",
      "product_external_id_1c": "uuid",
      "quantity": 10,
      "price_rub": 155.0,
      "is_preorder": false
    }
  ]
}
```

Допустимые статусы на входе EPF: `sent_to_manager`, `preorder` (см. `status_transition_matrix.md`).

### 1.6 Payload ответа в `incoming/`

Соответствует `OrderSyncResponse` в OpenAPI:

```json
{
  "order_id": "uuid",
  "request_id": "uuid",
  "external_id_1c": "uuid",
  "external_number_1c": "00001234",
  "status": "approved",
  "error": "",
  "manager_comment": "",
  "changes": []
}
```

При ошибке обработки файла EPF as-is выставляет `status: "error"` и заполняет `error` текстом исключения.

### 1.7 Артефакт ошибки для оператора

Оператор ищет проблему в двух местах:

| Место | Что смотреть | Действие |
|-------|--------------|----------|
| `error/{исходный_файл}.json` | Исходный payload заказа | Исправить данные / маппинг, положить исправленный файл в `outgoing/` |
| `incoming/response_*_{исходный_файл}.json` | Ответ EPF | Прочитать `error`, при необходимости `request_id` |

Рекомендуемый sidecar (to-be, фаза 6.3) — рядом с файлом в `error/`:

```json
{
  "request_id": "6c8f6dc2-07c1-4cbf-a174-f83823b1f506",
  "error_code": "EPF_IMPORT_FAILED",
  "message": "Недопустимый статус заказа для загрузки в 1С: draft",
  "timestamp": "2026-05-15T14:31:00+03:00",
  "source_file": "order_9f4b7bcc_20260515143000.json",
  "recovery_hint": "Проверьте status в JSON; допустимы sent_to_manager или preorder"
}
```

As-is EPF пишет только пару «исходник в error/ + response в incoming/»; sidecar добавляется в фазе 6 без изменения v1 JSON-ответа.

### 1.8 Сквозной `request_id`

| Участок | Правило v1 |
|---------|------------|
| HTTP API | Заголовок `X-Request-ID` (обязателен), дублируется в `ErrorResponse.request_id` |
| Файл заказа | Поле `request_id` в JSON `outgoing/` — **генерирует backend** при постановке в очередь |
| EPF | Пробрасывает в логи; в ответе `incoming/` — тот же `request_id`, если был во входе |
| PostgreSQL | `sync_logs.request_id`, `order_status_history` (детали) |

---

## 2. HTTP API (ссылки)

| Документ | Содержание |
|----------|------------|
| `documentation/05_appendix/openapi_sva_v1.yaml` | REST v1 |
| `documentation/03_integration/06_backend_endpoints_catalog.md` | Матрица эндпоинтов |
| `documentation/03_integration/status_transition_matrix.md` | Статусы заказа |
| `documentation/05_appendix/api_contract_conflict_log.md` | Журнал расхождений |

---

## 3. Повторная сверка с 1С (обязательно)

На шагах **6.4–6.5** development-plan:

1. Сверить фактические статусы в `ОбработатьЗаказИзPostgreSQL` с `status_transition_matrix.md`.
2. Проверить поля `outgoing`/`incoming` на стенде (реальная выгрузка/загрузка).
3. Расхождения — в `api_contract_conflict_log.md` до закрытия фазы 6.

---

## AsIs

- Файловый контракт v1 зафиксирован по реализации EPF (`ObjectModule.bsl`).
- `request_id` в файле заказа — to-be для backend; EPF уже логирует `request_id` из ответов API.

## ToBe

- Sidecar `.error.json` в каталоге `error/`.
- CI-проверка схемы имён файлов и JSON Schema для `outgoing/`.
