# 02. Requirements and MoSCoW Prioritization

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (разделы 4, 8, 9, 10, 11, 12)
- `documentation/02_architecture/05_database_erd_and_schema.md`

## Functional Requirements (MoSCoW)

### Must Have
- Регистрация/авторизация и связь пользователя с контрагентом.
- Каталог с фильтрацией и карточкой товара.
- Корзина и оформление заказа.
- Предзаказ через `product_transit`.
- Синхронизация `1С -> web` и `web -> 1С`.
- История статусов заказа.
- Обработка ошибок и логирование интеграции.
- При отправке заказа на согласование клиент получает ссылки на мессенджеры закрепленного менеджера.
- После `sent_to_manager` обработка заказа и корректировки выполняются менеджером только в `1С`.
- Клиент получает понятное уведомление об изменениях из `1С` (позиция отменена, изменено количество/цена, комментарий менеджера).
- В checkout клиент выбирает слот доставки: дата + половина дня (`first_half`/`second_half`).
- Информация о слоте хранится структурированно в web и дублируется в комментарий документа `ЗаказПокупателя` в `1С`.
- Согласование оплат и счетов выполняется через диалог с менеджером, без автоматического онлайн-эквайринга в R1.

### Should Have
- Повторный заказ из истории.
- Персональные предложения/акции.
- Расширенные логи в UI EPF.
- Correlation ID end-to-end.

### Could Have
- Smart recommendations.
- Offline mode для frontend.
- Multi-warehouse advanced stock routing.

### Won't Have (for current phase)
- Полная B2C витрина и публичный checkout.
- Real-time chat с менеджером внутри платформы.
- Автоматическое выставление/оплата счета в интерфейсе checkout (R1).

## Non-Functional Requirements

- API/web availability >= 99.5%.
- Order sync latency <= 60 sec.
- Catalog refresh <= 5 min.
- Security baseline: JWT/Bearer, TLS, RLS, audit trail.
- Observability: logs + metrics + alerting.

## Acceptance Metrics by Priority

| Priority | Requirement | Measurable Acceptance |
|---|---|---|
| Must | Order sync reliability | >= 98% orders imported without manual fix |
| Must | Status consistency | 0 unauthorized downgrade after `sent_to_manager` |
| Must | Accessibility | WCAG AA compliance on all screens |
| Should | Reorder speed | median <= 90 sec |
| Should | Conflict visibility | all conflicts produce audit entries |
| Could | Smart recommendations | non-blocking for go-live |

## AsIs

- Критичные функциональные и нефункциональные требования описаны в master.
- MoSCoW не был формально выделен отдельным артефактом.

## ToBe

- Привязать MoSCoW к релизам и capacity planning.
- Добавить traceability matrix: requirement -> story -> test -> release.

## SyncWithMaster

- Соответствует разделам 4, 8, 9, 10, 11, 12 из `documentation/02_architecture/SVA_web_master_documentation.md`.
