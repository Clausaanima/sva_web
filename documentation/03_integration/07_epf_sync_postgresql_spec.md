# 07. EPF `СинхронизацияСPostgreSQL` Specification

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (раздел 7, 16)
- `integration/1c/epf/СинхронизацияСPostgreSQL/Forms/ОсновнаяФорма/Ext/Form.xml`
- `integration/1c/epf/СинхронизацияСPostgreSQL.xml`
- `documentation/02_architecture/SVA_web_master_documentation.md`

## Purpose

EPF выполняет транспортную и операционную роль между `1С:УНФ` и web-контуром:
- формирует sync пакеты;
- принимает и обрабатывает заказы;
- ведет логи и состояние выполнения.

## Functional Scope

- Настройки путей: `outgoing`, `incoming`, `processed`, `error`, `to_postgresql`
- API параметры: URL, token, timeout, retry attempts
- Команды: full sync, delta sync, queue processing, API ping
- UI логов выгрузки/загрузки + список загруженных заказов

## Command Contract Table

| Command | Input | Pre-checks | Success Result | Failure Result |
|---|---|---|---|---|
| `ЗапуститьПолнуюСинхронизацию` | settings + full mode | folders available, API config valid | full package emitted/sent | package retained + logged error |
| `ЗапуститьДельтуЦенИОстатков` | settings + delta mode | same as above | delta package emitted/sent | retained + retry/error |
| `ОбработатьВходящуюОчередь` | outgoing files | JSON schema + status allowlist | 1C doc created, response file written | file moved to `error`, response status=error |
| `ПроверитьПодключениеAPI` | API URL/token | URL format + network access | ping success log | warning/error log |

## Exchange Contracts

- Outgoing order payload from web must contain `id`, `status`, items.
- Response payload from EPF includes `external_id_1c`, `external_number_1c`, `status`, `error`.

### Minimal Order Input Schema (web -> EPF)

```json
{
  "id": "string",
  "status": "sent_to_manager|preorder",
  "client_name": "string",
  "delivery_date": "YYYY-MM-DD",
  "delivery_slot": "first_half|second_half",
  "items": [
    {
      "product_external_id_1c": "uuid",
      "quantity": 1,
      "price": 100.0
    }
  ]
}
```

### EPF Response Schema (EPF -> web)

```json
{
  "external_id_1c": "uuid",
  "external_number_1c": "string",
  "status": "approved|preorder|error",
  "error": "string",
  "changes": [
    {
      "type": "item_canceled|qty_changed|price_changed",
      "item_name": "string",
      "old_value": "string",
      "new_value": "string",
      "reason": "string"
    }
  ],
  "manager_comment": "string"
}
```

## Operational Notes

- Ошибочные входные файлы перемещаются в `error`.
- Позитивные обработки перемещаются в `processed`.
- Состояние и часть логов сохраняются через fallback file storage.
- При создании `ЗаказПокупателя` EPF должен записать в комментарий структурированную строку:
  `СлотДоставки: <delivery_date>, <first_half|second_half>`.
- Любая корректировка состава заказа в `1С` должна попасть в `changes[]` ответа.

## RBAC for EPF Operations

| Role | View Settings | Execute Sync | Process Queue | View Logs | Change API Token |
|---|---|---|---|---|---|
| SalesManager | No | No | No | Limited | No |
| IntegrationOperator | Yes | Yes | Yes | Yes | No |
| SecurityAuditor | Read-only | No | No | Full audit | No |
| Admin | Yes | Yes | Yes | Full | Yes |

## UAT Scenarios (EPF)

| UAT ID | Scenario | Steps | Expected Result |
|---|---|---|---|
| UAT-EPF-01 | Full sync manual run | save settings -> run full | package created/sent, status success |
| UAT-EPF-02 | Queue import valid order | place JSON in outgoing -> process queue | 1C order created + response file in incoming |
| UAT-EPF-03 | Invalid JSON file | place malformed JSON -> process queue | file in error, error response produced |
| UAT-EPF-04 | API ping no URL | clear URL -> ping | warning message and no crash |
| UAT-EPF-05 | Status policy conflict | send downgrade after sent_to_manager | reject and log conflict |
| UAT-EPF-06 | Delivery slot mapping | send order with slot -> process queue | slot line is written to `ЗаказПокупателя.Комментарий` |
| UAT-EPF-07 | 1C item correction feedback | manager cancels item in 1C | response contains `changes[]`, client sees notification |

## AsIs

- Базовые операции и обработчики подтверждены в текущем EPF.
- Фактическая status support в импорте ограничена (`sent_to_manager`, `preorder`).

## ToBe

- Расширить поддержку статусной матрицы до полной согласованной модели.
- Добавить formal scheduled job management и health telemetry.

## SyncWithMaster

- Соответствует разделам 7 и 16 из `documentation/02_architecture/SVA_web_master_documentation.md`.
