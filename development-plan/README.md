# План разработки SVA Web (пошаговый)

Канонический **операционный** план: что делать, в каком порядке, что проверить и какие файлы открыть.

## С чего начать

1. Прочитайте [`00-how-to-use.md`](00-how-to-use.md) — правила прохождения шагов.
2. Откройте [`PROGRESS.md`](PROGRESS.md) — единый чеклист; колонка **👤** — шаги, где **вы** подтверждаете результат ([`owner-verification-gates.md`](owner-verification-gates.md)).
3. Агент на 👤-шагах следует [`AGENT-handoff-protocol.md`](AGENT-handoff-protocol.md): чеклист → ваш ответ → правки → снова вопрос «закрываем шаг?».
4. Отмечайте `[x]` только после прохождения **всех** проверок шага (включая 👤, если есть).
5. Идите по фазам **строго по номеру**, если в шаге не указаны явные предусловия для параллельной работы.
6. Справочник путей: [`references/file-index.md`](references/file-index.md).

## Фазы

| Фаза | Файл | Содержание |
|------|------|------------|
| 0 | [`phases/phase-00-orientation.md`](phases/phase-00-orientation.md) | Ориентация в репо, роли документов |
| 1 | [`phases/phase-01-contracts.md`](phases/phase-01-contracts.md) | Freeze API, статусы, OpenAPI, conflict log |
| 2 | [`phases/phase-02-database.md`](phases/phase-02-database.md) | Схема БД, миграции, RLS |
| 3 | [`phases/phase-03-backend.md`](phases/phase-03-backend.md) | FastAPI, эндпоинты, auth |
| 4 | [`phases/phase-04-frontend-foundation.md`](phases/phase-04-frontend-foundation.md) | Next.js, стек, OpenAPI client, layout |
| 5 | [`phases/phase-05-frontend-pages.md`](phases/phase-05-frontend-pages.md) | Экраны по `06_page_descriptions`; **5.11–5.13** — legal + cookie |
| P | [`phases/phase-pre1c-gates.md`](phases/phase-pre1c-gates.md) | **Gate до 1С:** цены, сессия, корзина, ошибки UX · [аудит](../documentation/planning/pre1c_ux_audit_2026-06-18.md) |
| 6 | [`phases/phase-06-epf-1c.md`](phases/phase-06-epf-1c.md) | Hardening EPF — **только после фазы P** |
| 7 | [`phases/phase-07-testing.md`](phases/phase-07-testing.md) | Unit, integration, e2e, regression |
| 8 | [`phases/phase-08-staging-uat.md`](phases/phase-08-staging-uat.md) | Предпрод, smoke, UAT |
| 9 | [`phases/phase-09-cicd.md`](phases/phase-09-cicd.md) | Пайплайн, гейты, approve-prod |
| 10 | [`phases/phase-10-production.md`](phases/phase-10-production.md) | Релиз, гиперкар, пострелиз |
| 11 | [`phases/phase-11-architecture-hardening.md`](phases/phase-11-architecture-hardening.md) | Кэш, HttpOnly сессия, SSR, Redis, индексы БД |
| 12 | [`phases/phase-12-business-logic.md`](phases/phase-12-business-logic.md) | Решения PO 2026-06-18: checkout, корзина, 1С, RBAC, rate limit · [эпик](../documentation/planning/epic_l02_business_logic_decisions.md) |
| 13 | [`phases/phase-13-content-admin.md`](phases/phase-13-content-admin.md) | Админ CMS: товары, фото, FAQ, категории · [эпик E02](../documentation/planning/epic_e02_staff_content_admin_cms.md) |

## Связь с другой документацией

| Документ | Роль |
|----------|------|
| [`documentation/planning/web_production_roadmap.md`](../documentation/planning/web_production_roadmap.md) | Высокоуровневые этапы до production (бизнес-взгляд) |
| [`documentation/04_operations/12_operations_support_and_roadmap.md`](../documentation/04_operations/12_operations_support_and_roadmap.md) | SLA, эксплуатация, эскалации |
| [`documentation/02_architecture/SVA_web_master_documentation.md`](../documentation/02_architecture/SVA_web_master_documentation.md) | Master source of truth по продукту и интеграции |
| [`documentation/04_operations/13_development_standards.md`](../documentation/04_operations/13_development_standards.md) | Стандарты кода, структура репо, аудит |
| [`AGENTS.md`](../AGENTS.md) | Краткие инструкции для Cursor-агентов |

**Правило:** при конфликте между планом и master — сначала обновить master, затем этот план.

## Текущий фокус (AsIs на 2026-05-20)

- `site/frontend/` — Next.js MVP (каталог, корзина, заказы, legal, FAQ).
- `site/backend/` — FastAPI MVP (auth, catalog, orders, FAQ, Alembic).
- Прогресс шагов: [`PROGRESS.md`](PROGRESS.md). Стандарты разработки — см. `13_development_standards.md`.
- Следующие приоритеты по плану: закрытие 👤-шагов, фаза 7 (тесты), фаза 9 (CI/CD).
