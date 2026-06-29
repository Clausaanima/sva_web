# 01. Project Overview

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (разделы 1, 2, 4, 5, 11, 14)
- `documentation/02_architecture/05_database_erd_and_schema.md`
- `documentation/02_architecture/SVA_web_master_documentation.md`

## 1.1 Резюме проекта

SVA web — B2B платформа для оптовой торговли цветами, синхронизированная с `1С:УНФ`.
`1С` является master по справочникам и учетным данным, web-контур — master по цифровому клиентскому опыту и заказам до проведения в `1С`.

## 1.2 Цели бизнеса

- Ускорить цикл заказа для оптовых клиентов.
- Снизить нагрузку менеджеров на ручную обработку.
- Обеспечить прозрачный статус заказа между web и `1С`.
- Стабилизировать качество данных (цены/остатки/предзаказы).

## 1.3 KPI

### Release-Blocking KPI Set (approved: full business set)

| KPI | Formula | Target | Release Gate |
|---|---|---|---|
| Conversion `catalog -> order` | orders_created / unique_catalog_sessions | >= 18% | blocking after pilot week |
| Reorder speed | median time from login to repeat order submit | <= 90 sec | blocking |
| Sync reliability | orders imported into 1C without manual fix / all orders | >= 98% | blocking |
| Order sync latency | p95 time `web submit -> 1C ack` | <= 60 sec | blocking |
| Service uptime | monthly availability API + web | >= 99.5% | blocking |

### KPI Measurement Windows

- Pilot acceptance window: 7 days on staging-like production load.
- Go-live tracking window: monthly for uptime, weekly for conversion/sync KPIs.

## 1.4 Версия документа

- Версия: `1.0.0`
- Статус: `Active`
- Последнее обновление: вручную при изменении бизнес-требований/архитектуры.

## 1.5 Business Scope Boundaries

- In-scope: B2B ordering lifecycle, sync with 1C, manager operations, core analytics.
- Out-of-scope (current phase): B2C storefront, public guest checkout, chatbot ordering.

## AsIs

- В проекте уже есть master-документация с архитектурными и эксплуатационными требованиями.
- Описаны статусы заказов, контур интеграции, базовые SLA, runbook и acceptance.

## ToBe

- KPI должны быть связаны с аналитикой и дашбордами.
- Метрики должны контролироваться на `staging` и `prod` в единой системе наблюдаемости.

## SyncWithMaster

- Соответствует разделам 1, 2, 4, 5, 11, 14 из `documentation/02_architecture/SVA_web_master_documentation.md`.
