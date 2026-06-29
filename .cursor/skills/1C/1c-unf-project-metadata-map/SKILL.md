---
name: 1c-unf-project-metadata-map
description: Карта метаданных 1С:УНФ для этого проекта (EPF СинхронизацияСPostgreSQL): пути, затрагиваемые объекты, реквизиты и форматы хранения. Используй при задачах про структуру метаданных УНФ, маппинг полей, JSON-контракты и доработку синхронизации 1С↔PostgreSQL.
---

# 1C UNF Project Metadata Map

Проектный skill для быстрых и точных ответов по метаданным УНФ, которые реально используются в интеграции `СинхронизацияСPostgreSQL`.

## Дополнительные материалы

- Полный перечень реквизитов/измерений/ресурсов по каждому затрагиваемому объекту: `reference.md`
- Этот `SKILL.md` содержит рабочий минимум и правила, `reference.md` — полную справочную выгрузку.

## Границы и согласованность

- `SKILL.md` описывает только рабочий срез, который реально используется в интеграции `СинхронизацияСPostgreSQL`.
- `reference.md` хранит полную структуру **тех же затрагиваемых объектов** (с дополнительными полями, которые могут не участвовать в текущем обмене).
- Если есть расхождение между кратким описанием в `SKILL.md` и детальными типами/составом полей в `reference.md`, считать верным `reference.md`.
- Если есть расхождение между документацией и исходниками, источником истины являются файлы из секции `Source of truth` ниже.

## Source of truth

Используй в таком приоритете:

1. `integration/1c/epf/СинхронизацияСPostgreSQL/Ext/ObjectModule.bsl`
2. `integration/1c/epf/СинхронизацияСPostgreSQL/Forms/ОсновнаяФорма/Ext/Form.xml`
3. `integration/1c/epf/СинхронизацияСPostgreSQL/Forms/ОсновнаяФорма/Ext/Form/Module.bsl`
4. `integration/1c/cf/...` (объекты метаданных УНФ)
5. `documentation/03_integration/07_epf_sync_postgresql_spec.md`

`integration/1c/epf/СинхронизацияСPostgreSQL/Forms/ОсновнаяФорма/Ext/Form.xml` считать вспомогательным draft-описанием формы (в нем могут быть элементы, которых нет в актуальном `Form.xml`).

## Структура хранения в проекте

- Конфигурация УНФ (read-only база для анализа): `src/cf`
- Внешняя обработка интеграции (рабочая зона): `integration/1c/epf/СинхронизацияСPostgreSQL`
- Главный модуль логики обмена: `integration/1c/epf/СинхронизацияСPostgreSQL/Ext/ObjectModule.bsl`
- Форма и реквизиты UI: `integration/1c/epf/СинхронизацияСPostgreSQL/Forms/ОсновнаяФорма/Ext/Form.xml`
- Клиент/сервер обработчики формы: `integration/1c/epf/СинхронизацияСPostgreSQL/Forms/ОсновнаяФорма/Ext/Form/Module.bsl`

## Затрагиваемые метаданные УНФ

Ниже только объекты, к которым есть фактические обращения из текущего EPF.
Детализация всех их полей приведена в `reference.md`.

### 1) Внешняя обработка `СинхронизацияСPostgreSQL`

Файл: `integration/1c/epf/СинхронизацияСPostgreSQL/Forms/ОсновнаяФорма/Ext/Form.xml`

Реквизиты формы:

- `ПапкаOutgoing`: `xs:string`
- `ПапкаIncoming`: `xs:string`
- `ПапкаProcessed`: `xs:string`
- `ПапкаError`: `xs:string`
- `ПапкаToPostgreSQL`: `xs:string`
- `ApiURL`: `xs:string`
- `ApiToken`: `xs:string` (в UI `PasswordMode=true`)
- `ApiTimeoutСек`: `xs:decimal` (digits=10, fraction=0)
- `ApiМаксимумПопыток`: `xs:decimal` (digits=10, fraction=0)
- `ОрганизацияСсылка`: `cfg:CatalogRef.Организации`
- `СкладСсылка`: `cfg:CatalogRef.СтруктурныеЕдиницы`
- `ОрганизацияПоУмолчанию`: `xs:string` (хранится GUID строкой)
- `СкладПоУмолчанию`: `xs:string` (хранится GUID строкой)
- `СтатусПоследнегоЗапуска`: `xs:string`
- `ЛогиВыгрузки`: `v8:ValueTable(ДатаВремя:string(30), Файл:string(250), Статус:string(30), Сообщение:string)`
- `ЛогиЗагрузки`: `v8:ValueTable(ДатаВремя:string(30), Файл:string(250), Статус:string(30), Сообщение:string)`
- `ЗагруженныеЗаказы`: `v8:ValueTable(ДатаВремя:string(30), WebID:string(100), Номер1С:string(30), СтатусWeb:string(30), Клиент:string(200), ЗаказСсылка:cfg:DocumentRef.ЗаказПокупателя)`

### 2) Документ `Документ.ЗаказПокупателя`

Файл: `integration/1c/cf/Documents/ЗаказПокупателя.xml`

Задействовано из EPF:

- Стандартный реквизит `Date` (`xs:dateTime`) -> в коде `НовыйЗаказ.Дата`
- Реквизит `Комментарий` (`xs:string`) -> `НовыйЗаказ.Комментарий`
- Реквизит `Организация` (`cfg:CatalogRef.Организации`)
- Реквизит `Контрагент` (`cfg:CatalogRef.Контрагенты`)
- Реквизит `ДатаИзменения` (`xs:dateTime`)

Табличная часть `Запасы`:

- `Номенклатура`: `cfg:CatalogRef.Номенклатура` (в объекте также поддержан строковый вариант)
- `Характеристика`: `cfg:CatalogRef.ХарактеристикиНоменклатуры`
- `Количество`: `xs:decimal(15,3)`
- `Цена`: `xs:decimal(15,2)`
- `СтруктурнаяЕдиницаРезерв`: `cfg:CatalogRef.СтруктурныеЕдиницы`

### 3) Справочник `Справочник.Контрагенты`

Файл: `integration/1c/cf/Catalogs/Контрагенты.xml`

- `ИНН`: `xs:string(12)`
- Поиск по наименованию идет по стандартному `Description` (длина каталога `DescriptionLength=100`)

### 4) Справочник `Справочник.Номенклатура`

Файл: `integration/1c/cf/Catalogs/Номенклатура.xml`

- `Артикул`: `xs:string(50)`
- `ДатаИзменения`: `xs:dateTime (DateTime)`
- Поиск по наименованию идет по стандартному `Description` (`DescriptionLength=100`)

### 5) Справочник `Справочник.ХарактеристикиНоменклатуры`

Файл: `integration/1c/cf/Catalogs/ХарактеристикиНоменклатуры.xml`

- Владельцы (`Owners`): `Catalog.Номенклатура`, `Catalog.КатегорииНоменклатуры`
- Поиск по имени характеристики идет по стандартному `Description` (`DescriptionLength=150`)

### 6) Справочники-ссылки

Используются как ссылочные типы в EPF:

- `Справочник.Организации` (`integration/1c/cf/Catalogs/Организации.xml`)
- `Справочник.СтруктурныеЕдиницы` (`integration/1c/cf/Catalogs/СтруктурныеЕдиницы.xml`)

### 7) Регистр сведений `РегистрСведений.ЦеныНоменклатуры`

Файл: `integration/1c/cf/InformationRegisters/ЦеныНоменклатуры.xml`

- Измерение `Номенклатура`: `cfg:CatalogRef.Номенклатура`
- Измерение `ВидЦен`: `cfg:CatalogRef.ВидыЦен`
- Ресурс `Цена`: `xs:decimal(15,2), Nonnegative`

Использование в EPF: `СрезПоследних(&Момент, Номенклатура = &Номенклатура)`.

### 8) Регистр накопления `РегистрНакопления.ЗапасыНаСкладах`

Файл: `integration/1c/cf/AccumulationRegisters/ЗапасыНаСкладах.xml`

- Измерение `Номенклатура`: `cfg:CatalogRef.Номенклатура`
- Измерение `СтруктурнаяЕдиница`: `cfg:CatalogRef.СтруктурныеЕдиницы`
- Ресурс `Количество`: `xs:decimal(15,3)`

Использование в EPF: `Остатки(&Момент, Номенклатура = &Номенклатура)`.

## JSON-контракты интеграции

## Web -> 1C (заказ)

Минимально обязательные поля:

- `id`: string
- `status`: string (`sent_to_manager` | `preorder`)
- `items` или `order_items`: array

Поля позиций:

- `product_external_id_1c`: GUID string (36) или
- `article`: string или
- `product_name`: string
- `quantity`: number (default 1)
- `price`: number
- `characteristic_external_id_1c`: GUID string (optional)
- `characteristic_name`: string (optional)
- `warehouse_external_id_1c`: GUID string (optional)

## 1C -> Web (response)

- `external_id_1c`: GUID string | empty
- `external_number_1c`: string
- `status`: `approved | preorder | error`
- `error`: string

## 1C -> PostgreSQL (products пакет)

- `sync_type`: `full | delta | ping`
- `generated_at`: `yyyy-MM-ddTHH:mm:ss`
- `products[]`: `external_id_1c`, `name`, `article`, `updated_at_1c`
- `product_prices[]`: `product_external_id_1c`, `price_type`, `price`
- `product_stocks[]`: `product_external_id_1c`, `warehouse`, `qty`

## Файлы и форматы хранения

- XML метаданные: UTF-8, формат XCF (`MetaDataObject`, namespace `http://v8.1c.ru/8.3/MDClasses`)
- BSL модули: `*.bsl`
- JSON обмена/состояния: UTF-8, запись/чтение через `ЗаписьJSON/ЧтениеJSON`
- Fallback-файлы EPF (каталог `...to_postgresql\state\`):
  - `settings.json`
  - `state.json`
  - `background_user_log.json` (json lines)
  - `imported_orders_log.json` (json lines)

## Правила для доработок

1. Сначала менять `integration/1c/epf/...`, `src/cf` использовать как источник схемы.
2. Любой новый маппинг полей фиксировать сразу в этом skill (объект, реквизит, тип, формат).
3. Для ссылок на объекты передавать GUID строкой; в EPF резолвить через `УникальныйИдентификатор`.
4. Даты в JSON передавать только в формате ISO-подобной строки `yyyy-MM-ddTHH:mm:ss` или `yyyy-MM-dd`.
5. Все обменные файлы писать в UTF-8.

## Быстрый чеклист перед изменениями

- [ ] Определен объект метаданных и его путь в конфигурации УНФ или `integration/1c/epf/`
- [ ] Уточнен тип реквизита (string/number/date/ref/value table)
- [ ] Проверен JSON-контракт (вход/выход)
- [ ] Проверены fallback-файлы/логи при изменении процесса обмена
- [ ] Обновлен этот skill при появлении новых полей/объектов

