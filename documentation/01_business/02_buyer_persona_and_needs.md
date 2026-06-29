# 02. Buyer Persona and Business Needs

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (разделы 3, 4, 10)
- `documentation/02_architecture/SVA_web_master_documentation.md`

## 2.1 Целевая аудитория

### Persona A: Оптовый клиент (магазин/салон)
- Возраст: 28-50
- Цель: быстро заказать стабильный ассортимент
- Pain: ручные согласования, неактуальные остатки
- Need: быстрый reorder, предсказуемая доставка, видимость статусов

### Persona B: Декоратор/флорист-проектник
- Возраст: 25-45
- Цель: собрать нестандартный заказ под проект
- Pain: сложно найти нужные позиции и сроки поставки
- Need: фильтры, теги, «цветы в пути», быстрый контакт с менеджером

### Persona C: Менеджер продаж (внутренний)
- Возраст: 30-55
- Цель: обработать заказ без потери информации
- Pain: несогласованные статусы между web и `1С`
- Need: прозрачные логи, понятные ошибки, оперативный replay

## 2.2 Проблемы текущих клиентов

- Неочевидный путь от выбора товара к завершенному заказу.
- Риск рассинхронизации цен/остатков при ручной коммуникации.
- Высокая зависимость от менеджера в типовых действиях.
- Низкая прозрачность причин ошибок.

## Jobs-to-be-Done Mapping

| Persona | Job | Success Metric |
|---|---|---|
| Buyer | Быстро сформировать закупку на неделю | order completion <= 2 min |
| Decorator | Собрать проектный заказ с нестандартными позициями | preorder completion without manager escalation |
| SalesManager | Обработать заказ без ручного дублирования данных | 1C import success >= 98% |

## Persona-Specific UX Constraints

- Buyer: максимум 3 шага до checkout.
- Decorator: обязательна видимость ETA/транзита.
- SalesManager: error details должны быть actionable.

## 2.3 Ценность платформы

- Unified ordering channel.
- Faster transaction cycle.
- Lower operational risk through structured integration.

## AsIs

- Аудитории и UX-принципы уже описаны в master-документе.
- Глубокая карта персон и анти-персон ранее не выделялась отдельным файлом.

## ToBe

- Дополнить количественными данными (опросы, NPS, conversion by persona).
- Привязать persona metrics к продуктовым KPI в аналитике.

## SyncWithMaster

- Соответствует разделам 3, 4, 10 из `documentation/02_architecture/SVA_web_master_documentation.md`.
