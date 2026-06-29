# Индекс файлов репозитория (для плана разработки)

Быстрая навигация: **зачем открывать файл** при выполнении шагов.

## Продукт и требования

| Путь | Когда открывать |
|------|-----------------|
| `documentation/02_architecture/SVA_web_master_documentation.md` | Любой спор по бизнес-логике, статусам, интеграции |
| `documentation/01_business/02_requirements_moscow.md` | MoSCoW, scope MVP |
| `documentation/01_business/04_legal_compliance_checklist_rf.md` | Юридический чек-лист РФ (B2B, ПДн, cookie) |
| `documentation/01_business/legal/` | Утверждённые тексты для `/privacy`, `/terms`, … |
| `documentation/01_business/02_user_stories_and_use_cases.md` | Сценарии пользователей |
| `documentation/05_appendix/user_stories_full.md` | Полный список stories |
| `documentation/05_appendix/acceptance_checklist.md` | Критерии приёмки релиза |

## UI / UX

| Путь | Когда открывать |
|------|-----------------|
| `documentation/06_page_descriptions/01_site_pages_structure.md` | Вёрстка любого экрана (канон структуры) |
| `documentation/06_page_descriptions/08_implemented_mvp_features.md` | Что уже сделано: корзина, профиль, FAQ (код + API) |
| `documentation/06_page_descriptions/05_cart_and_checkout_ux.md` | UX корзины и checkout |
| `documentation/06_page_descriptions/06_profile_and_orders_ux.md` | UX профиля и заказов |
| `documentation/06_page_descriptions/07_faq_help_ux.md` | UX FAQ / помощи |
| `documentation/06_page_descriptions/13_admin_panel_b2b_access_ux.md` | UX админки B2B-доступа |
| `documentation/06_page_descriptions/14_admin_content_cms_ux.md` | UX админ CMS: товары, фото, FAQ |
| `documentation/07_style_guide/style-guide.md` | Цвета, типографика, токены |
| `documentation/07_style_guide/catalog-page.html` | Референс каталога |
| `documentation/07_style_guide/example-style-page.html` | Примеры компонентов |
| `documentation/01_business/03_web_design_system.md` | Стек UI, AsIs/ToBe |
| `documentation/01_business/03_wireframes_screen_spec.md` | Список экранов |
| `site/resources/brand/sva-*.svg` | Логотипы, графика |
| `site/resources/images/` | Фото товаров (прототип) |

## Архитектура и БД

| Путь | Когда открывать |
|------|-----------------|
| `documentation/02_architecture/04_system_architecture_c4.md` | Границы систем |
| `documentation/02_architecture/05_database_erd_and_schema.md` | Таблицы, связи, ограничения |
| `documentation/02_architecture/05_database_rls_backup_migrations.md` | RLS, бэкапы, миграции |
| `documentation/05_appendix/dbdiagram_schema.dbml` | DBML-схема |
| `project/database/scripts/Script-*.sql` | Черновики SQL (**не** канон для prod-миграций) |

## API и интеграция

| Путь | Когда открывать |
|------|-----------------|
| `documentation/05_appendix/openapi_sva_v1.yaml` | Контракт REST API |
| `documentation/03_integration/06_backend_endpoints_catalog.md` | Каталог эндпоинтов (markdown) |
| `documentation/03_integration/06_backend_architecture_fastapi.md` | Структура backend |
| `documentation/05_appendix/api_contract_conflict_log.md` | Расхождения OpenAPI ↔ каталог |
| `documentation/03_integration/07_1c_sync_strategy.md` | Стратегия синхронизации |
| `documentation/03_integration/07_epf_sync_postgresql_spec.md` | Контракт EPF ↔ PostgreSQL |
| `integration/1c/epf/СинхронизацияСPostgreSQL/` | Исходники EPF |
| `.cursor/skills/1C/1c-unf-project-metadata-map/SKILL.md` | Маппинг полей 1С |

## Frontend / Backend (код)

| Путь | Когда открывать |
|------|-----------------|
| `documentation/02_architecture/ADR-005_nextjs_frontend.md` | Решение по стеку UI |
| `documentation/03_integration/08_frontend_nextjs_architecture.md` | Модули, роуты, тесты |
| `site/frontend/package.json` | Зависимости frontend |
| `site/frontend/src/app/globals.css` | CSS-токены SVA |
| `site/frontend/.env.example` | Переменные окружения |
| `site/backend/app/api/v1/users.py` | Профиль, stats, manager, default client |
| `site/backend/app/api/v1/faq.py` | Публичный FAQ |
| `site/backend/scripts/seed_dev_data.py` | Dev-сид (demo, FAQ, контрагенты, каталог, заказы) |
| `site/backend/scripts/seed_demo_orders.py` | Только демо-заказы (история + дашборд) |
| `site/frontend/src/components/features/faq/` | FAQ UI |
| `site/frontend/src/components/features/profile/` | Профиль и сводка |
| `site/frontend/src/config/navigation.ts` | MAIN_NAV (5 пунктов) |

## QA / Ops / Релиз

| Путь | Когда открывать |
|------|-----------------|
| `documentation/04_operations/10_testing_and_quality_strategy.md` | Стратегия тестов |
| `documentation/04_operations/09_security_standards.md` | Безопасность |
| `documentation/04_operations/11_devops_deployment_and_observability.md` | DevOps |
| `documentation/04_operations/18_admin_panel_manager_guide_v1.md` | Руководство менеджера: B2B admin |
| `documentation/04_operations/19_content_admin_manager_guide_v1.md` | Руководство: контент сайта (CMS) |
| `documentation/planning/web_production_roadmap.md` | Этапы до production (обзор) |
| `documentation/planning/epic_l02_business_logic_decisions.md` | Решения PO: заказы, корзина, 1С, admin RBAC (фаза 12) |
| `documentation/planning/pre1c_ux_audit_2026-06-18.md` | Аудит UX до 1С; gate фаза P |
| `documentation/planning/pre1c_security_audit_2026-06-18.md` | OWASP security audit; шаги P.21–P.32 |
| `documentation/planning/epic_e01_b2b_access_admin_and_first_login.md` | B2B-доступ: welcome + admin |
| `documentation/planning/epic_e02_staff_content_admin_cms.md` | Админ CMS: товары, фото, FAQ |
| `development-plan/phases/phase-13-content-admin.md` | Фаза 13: реализация CMS |

## План разработки (эта папка)

| Путь | Когда открывать |
|------|-----------------|
| `development-plan/PROGRESS.md` | Ежедневно — статус шагов |
| `development-plan/phases/phase-*.md` | Текущая фаза работ |
| `development-plan/phases/phase-05-frontend-pages.md` §5.11–5.13 | Legal-страницы, cookie-баннер |
| `development-plan/phases/phase-pre1c-gates.md` | Фаза P: блокер до EPF 1С |
