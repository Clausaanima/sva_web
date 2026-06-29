# 13. Стандарты разработки (код и структура репозитория)

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md`
- `documentation/05_appendix/openapi_sva_v1.yaml` — публичный контракт API v1
- `documentation/03_integration/06_backend_architecture_fastapi.md`
- `documentation/03_integration/08_frontend_nextjs_architecture.md`
- `documentation/07_style_guide/style-guide.md`
- `documentation/04_operations/09_security_standards.md`
- `documentation/04_operations/10_testing_and_quality_strategy.md`
- Настоящий файл — **операционный свод** для разработчиков и агентов (AsIs + целевые правила)

## AsIs

Репозиторий **соответствует** заявленной многослойной архитектуре в основных зонах: разделение `site/frontend` и `site/backend`, контракт OpenAPI, префикс `/api/v1`, слои FastAPI (api → services → repositories → schemas), App Router Next.js с группами маршрутов и `features/*`.

**Отклонения и пробелы** (аудит 2026-05-20) — см. раздел [Аудит соответствия](#аудит-соответствия-2026-05-20).

## ToBe

- Prettier для frontend
- Playwright E2E (см. `10_testing_and_quality_strategy.md`)
- GitLab/self-hosted pipeline (если не GitHub)
- Постепенный перевод тестов на фикстуры из `conftest.py`

## SyncWithMaster

При изменении контракта API, RLS, статусов заказа или структуры каталога — сначала master и OpenAPI, затем код и этот документ (если меняются соглашения).

---

## 1. Структура репозитория

| Путь | Назначение | Правило |
|------|------------|---------|
| `site/frontend/` | Next.js 15, TypeScript | Весь UI-код только здесь |
| `site/backend/` | FastAPI, Alembic, pytest | Весь API и миграции только здесь |
| `site/resources/` | Бренд, статика вне `public/` | Не дублировать без причины с `frontend/public/` |
| `documentation/` | Спеки, ADR, OpenAPI | Источник истины для контрактов и UX |
| `development-plan/` | Пошаговый план, `PROGRESS.md` | Шаги с 👤 — handoff владельцу (см. `.cursor/rules/development-plan-owner-gates.mdc`) |
| `integration/1c/` | EPF 1С | Не смешивать с Python/TS |
| `project/` | Черновики SQL, архив | Не production-миграции без Alembic |
| `.cursor/rules/` | Правила для агентов | Краткие; детали — в `documentation/` |

**Запрещено:** новый прикладной код в корне (`src/`, `assets/` удалены намеренно).  
**Корневой** `package.json` — только обёртка для `site/frontend` (`dev`, `build:frontend`).

Точка входа для людей: [`README.md`](../../README.md).  
Для агентов: [`AGENTS.md`](../../AGENTS.md).

---

## 2. Contract-first API

1. Публичные эндпоинты описываются в `documentation/05_appendix/openapi_sva_v1.yaml`.
2. Реализация — под префиксом `/api/v1` (`app.core.config.Settings.api_prefix`).
3. После изменения контракта:
   - обновить YAML;
   - реализовать в `app/api/v1/`;
   - на фронте: `cd site/frontend && npm run generate:api` → `src/lib/api/generated/schema.d.ts`;
   - прогнать `app/tests/test_health.py` (сверка с контрактом) и тематические тесты.
4. Ошибки — единый JSON-envelope (`request_id`, `error_code`, `subcode`, `message`, опционально `recovery_hint`, `details`). Не возвращать сырые traceback клиенту.

---

## 3. Backend (FastAPI)

### 3.1 Слои и зависимости

```
app/api/v1/          # роутеры, Query/Depends, маппинг в Pydantic
app/api/dependencies/# auth и общие Depends
app/services/        # оркестрация, политики (catalog_search, orders_service)
app/repositories/    # SQL, фильтры, RLS-контекст
app/schemas/         # Pydantic request/response
app/domain/          # чистые типы/enum без I/O
app/core/            # config, database
app/security/        # JWT, пароли
```

| Допустимо | Запрещено |
|-----------|-----------|
| Router → Service → Repository | SQL в роутере |
| Repository → `text()` / ORM | Бизнес-ветвления в repository без сервиса |
| `ApiException` из сервиса/роутера | Произвольные HTTPException с разным форматом |

### 3.2 Именование и файлы

- Модули: `snake_case.py`
- Роутеры: `router = APIRouter(prefix="...", tags=[...])`, сборка в `app/api/v1/router.py`
- Фильтры списков: dataclass в repository (`CatalogFilters`) + сборка query в `services/` при необходимости
- Миграции: Alembic `alembic/versions/` + при необходимости SQL в `versions/sql/`
- Импорты: абсолютные `from app....` (запуск из `site/backend`)

### 3.3 Конфигурация и секреты

- Секреты и URL — только через `.env` / переменные окружения (см. `.env.example`)
- Не коммитить `.env`, пароли, ключи JWT production
- Два подключения к БД: admin (`postgres`) для auth lookup, `sva_api` для RLS (см. `app/core/database.py`)

### 3.4 Тесты

- Каталог: `app/tests/test_*.py`
- Новый эндпоинт — минимум happy-path + 404/403 где применимо
- Интеграционные тесты сейчас используют живую БД с seed — учитывать при локальном запуске
- Целевое состояние: `conftest.py`, фикстуры клиента и транзакций (см. ToBe)

### 3.5 Python: типичные антипаттерны

Чек-лист для code review (аудит 2026-06-18, [обзор на Habr](https://habr.com/ru/articles/986496/)):

| Антипаттерн | Правило в SVA Web | Где смотреть |
|-------------|-------------------|--------------|
| Изменяемые аргументы по умолчанию (`def f(x, items=[])`) | `None` в сигнатуре или `Field(default_factory=list)` в Pydantic | `app/schemas/` |
| Слепой `except:` / `except Exception: pass` | Ловить ожидаемые типы; широкий `Exception` — только с `logger.debug(..., exc_info=True)` или `logger.exception` + осознанный fallback | `app/cache/redis.py`, `app/api/exception_handlers.py` |
| Синхронный I/O в `async def` | Основные роуты — **синхронные** `def` + sync SQLAlchemy (thread pool FastAPI). В `async` — только `httpx.AsyncClient` / `await`; блокирующее чтение файлов — `asyncio.to_thread()` | `app/integrations/catalog_images.py`, `app/integrations/gigachat_client.py` |
| Позднее связывание в циклах (`lambda: x * i`) | «Замораживать» значение через аргумент по умолчанию: `lambda x, i=i: x * i` | — |
| Naive datetime (`datetime.now()` без TZ) | `datetime.now(UTC)` в Python; в БД — `TIMESTAMPTZ` и `NOW()` | `app/security/jwt_tokens.py`, `alembic/versions/sql/` |

**Кэш Redis (ADR-010):** при недоступности Redis или ошибке чтения кэш **деградирует** в режим BYPASS (ответ из loader/БД), но ошибка **логируется** на уровне `DEBUG` с `exc_info=True` — не глотать молча (`app/cache/redis.py`).

**Fitting room / внешние API:** локальные фото каталога читаются через `asyncio.to_thread(_read_local_catalog_file, ...)`, чтобы не блокировать event loop при `visualize_bouquet`.

---

## 4. Frontend (Next.js)

### 4.1 Структура `src/`

```
app/                    # App Router: страницы, layout, route groups (auth)|(shop)|(account)
components/
  ui/                   # shadcn-примитивы (минимальный набор)
  features/<domain>/    # экранная логика: catalog, cart, orders, auth, …
  layout/               # AppShell, nav, footer
  feedback/             # loading, error, empty, maintenance
lib/
  api/                  # openapi-fetch client, generated schema
  <domain>/             # queries, filters, mappers (catalog, orders, auth, …)
config/                 # navigation.ts и статическая конфигурация
stores/                 # Zustand (корзина)
middleware.ts           # auth gate, maintenance
```

### 4.2 Именование

- Файлы компонентов: `kebab-case.tsx` (`catalog-view.tsx`)
- Хуки: `use-*.ts`
- Импорты: алиас `@/` → `src/` (не относительные `../../` через несколько уровней без нужды)
- Client components: директива `"use client"` только где есть состояние/браузерные API

### 4.3 Данные и API

- HTTP только через `lib/api/client.ts` (`openapi-fetch` + типы из OpenAPI)
- Заголовок `X-Request-ID` на каждый запрос (middleware клиента)
- Серверное состояние списков: TanStack Query (`lib/*/queries.ts`), ключи запросов стабильны
- Фильтры каталога: синхронизация с URL (`useCatalogFilters`, `filters.ts`)
- Корзина: Zustand, без персистентного серверного черновика в MVP

### 4.4 UI и копирайт

- Визуальные токены: `documentation/07_style_guide/style-guide.md` → `app/globals.css`
- Пользовательские тексты — **русский**; латиница допустима в названиях сортов, брендах, технических метках (SVA, Flora, B2B)
- Маршруты URL могут быть латиницей (`/checkout`, `/catalog`)
- Состояния: `LoadingState`, `ErrorState`, `EmptyState` из `components/feedback/`

### 4.5 Качество

- `npm run lint` перед коммитом фронта
- `strict: true` в `tsconfig.json` — не ослаблять без ADR
- Целевое: Vitest + Playwright (см. architecture doc § Testing)

### 4.6 Золотые практики данных и кэша (TanStack Query + Next.js)

#### Обязательные принципы

- Один источник HTTP: только `lib/api/client.ts`.
- Query-ключи только из детерминированных примитивов (scope, page, filters, ids).
- URL управляет фильтрами списка (`q`, category, page): UI → URL → queryKey → API.
- После mutation — точечный `invalidateQueries`, не глобальный сброс кэша.
- Для пагинации использовать `placeholderData: keepPreviousData`.
- Поиск с debounce (`250-400 ms`) и отменой устаревших запросов (`AbortSignal`).
- Независимые загрузки запускать параллельно (`useQueries` или несколько query в одном рендере).
- Зависимые загрузки включать через `enabled`.

#### Базовые параметры кэша

| Сценарий | `staleTime` | `gcTime` | Retry |
|---|---:|---:|---:|
| Каталог, FAQ, справочники | 5-10 мин | 30-60 мин | 1 |
| Профиль, клиенты, менеджер | 30-120 сек | 10-30 мин | 1 |
| Заказы (списки/детали) | 15-60 сек | 10-20 мин | 1 |
| Критичные мутации (checkout/status) | — | — | 0 (ручной retry с UX) |

#### Карта параллельной загрузки (SVA)

| Экран | Параллельно | Последовательно |
|---|---|---|
| Каталог | `catalog list` + `filter options` | — |
| Профиль | `me` + `manager` + `faq` | `purchase-stats` после `me.client_id` (если требуется) |
| Checkout | `cart summary` + `manager contact` | submit только после валидности формы |
| Orders | `orders list` + lazy `order details` | деталь при открытии строки |

#### UX-политика загрузок

- Первый вход: skeleton.
- Фоновый refetch: inline-indicator, без блокировки экрана.
- Пустая выдача (`EmptyState`) отделена от ошибки (`ErrorState`).
- Не показывать full-page loading при смене фильтра/страницы, если есть предыдущие данные.

---

## 5. Документация и план разработки

Новые файлы в `documentation/` по возможности содержат блоки: **SourceOfTruth**, **AsIs**, **ToBe**, **SyncWithMaster** (см. `00_docs_index.md`).

Изменения API → OpenAPI + при необходимости `03_integration/contract_v1.md` + реестр MVP `06_page_descriptions/08_implemented_mvp_features.md`.

Работа по `development-plan/`: не закрывать шаги с 👤 без ответа владельца.

---

## 6. Git и ревью

- Коммиты — только по запросу; сообщения — полные предложения, фокус на «зачем»
- Не коммитить секреты, `.env`, артефакты сборки
- PR: описание изменений + test plan
- Не `push --force` на `main`/`master` без явного согласования

---

## 7. Локальная разработка

| Сервис | Команда | Порт |
|--------|---------|------|
| Frontend | `npm run dev` из `site/frontend` или `npm run dev:restart` из корня | 3000 |
| Backend | uvicorn из `site/backend` (см. README) | 8000 |

После изменений в `site/**` или OpenAPI — перезапуск dev (правило `.cursor/rules/restart-dev-after-site-changes.mdc`).

---

## Аудит соответствия (2026-05-20)

| Область | Статус | Комментарий |
|---------|--------|-------------|
| Разделение frontend/backend | ✅ | Чёткие границы `site/` |
| OpenAPI как контракт | ✅ | YAML + `generate:api` + тест сверки |
| Слои FastAPI | ✅ | api / services / repositories |
| App Router + feature folders | ✅ | `(shop)`, `(account)`, `features/*` |
| RLS и dual DB | ✅ | `database.py`, роль `sva_api` |
| Единый error envelope | ✅ | `ApiError`, exception_handlers |
| Auth middleware + JWT | ✅ | `middleware.ts`, refresh flow |
| ESLint + TS strict (frontend) | ✅ | `eslint.config.mjs`, `strict: true` |
| Pytest (backend) | ✅ | `app/tests/*` |
| Документация governance | ✅ | `00_docs_index`, master doc |
| CI/CD в репозитории | ✅ | `.github/workflows/ci.yml` |
| Ruff / pyproject | ✅ | `pyproject.toml`, `requirements-dev.txt` |
| Prettier (frontend) | ⚠️ | Следующий шаг |
| Frontend Vitest | ✅ | `npm run test` |
| Playwright E2E | ⚠️ | Фаза 7 плана |
| `conftest.py` | ✅ | `SVA_SKIP_INTEGRATION` для unit job |
| CI seed без XLSX | ✅ | `scripts/seed_ci_minimal.py` |
| `AGENTS.md` | ✅ | Корень репозитория |
| Orval в architecture doc | ⚠️ | Фактически `openapi-typescript` — исправить формулировку в 08_* |
| `development-plan/README` AsIs | ⚠️ | Упоминание «заглушек» устарело |
| Корневой README: путь `development-plan` | ⚠️ | План в корне, не в `documentation/` |

**Итог:** структура и паттерны кода **соответствуют принятым стандартам проекта**; основные риски — отсутствие CI, форматтеров и автотестов на фронте, устаревшие фрагменты документации.

---

## Связанные правила Cursor

| Файл | Область |
|------|---------|
| `.cursor/rules/project-development-standards.mdc` | Общие стандарты (always apply) |
| `.cursor/rules/site-frontend-standards.mdc` | `site/frontend/**` |
| `.cursor/rules/site-backend-standards.mdc` | `site/backend/**` |
| `.cursor/rules/development-plan-owner-gates.mdc` | `development-plan/**` |
| `.cursor/rules/restart-dev-after-site-changes.mdc` | Перезапуск dev |

---

## История изменений

| Дата | Версия | Изменение |
|------|--------|-----------|
| 2026-05-20 | 1.0.0 | Первый аудит и фиксация стандартов |
| 2026-05-20 | 1.1.0 | CI, Ruff, Vitest, conftest, seed_ci_minimal (см. `planning/quality_gates_implementation_plan.md`) |
| 2026-05-27 | 1.2.0 | Добавлены золотые практики: кэш, поток данных, параллельная загрузка (Frontend §4.6) |
| 2026-06-10 | 1.3.0 | **Фаза 11 (architecture hardening):** ADR-010/011; `cache-policy.ts`; HttpOnly BFF-сессия; SSR главная/FAQ/каталог; HTTP Cache-Control; Redis read-through (facets/FAQ/stats, без stock); индексы каталога + `catalog_query_baseline.md`; security headers в `next.config.ts`; rate limit login (BFF + `/api/v1/auth/login`) |
| 2026-06-18 | 1.3.1 | Backend §3.5: антипаттерны Python; логирование Redis BYPASS; `asyncio.to_thread` для чтения фото каталога в fitting room |
