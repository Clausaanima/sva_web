# SVA Web Backend

## API (development-plan 3.1+)

**Стек:** FastAPI · Uvicorn · SQLAlchemy  
**Контракт OpenAPI:** `documentation/05_appendix/openapi_sva_v1.yaml` (подгружается в `/docs` и `/openapi.json`)

### Auth (3.2)

| Метод | Путь | Назначение |
|-------|------|------------|
| POST | `/api/v1/auth/login` | JWT access + refresh |
| POST | `/api/v1/auth/refresh` | Ротация refresh, новая пара токенов |
| POST | `/api/v1/auth/logout` | Отзыв refresh (204) |
| GET | `/api/v1/me` | Профиль (Bearer) |
| GET | `/api/v1/clients` | Контрагенты пользователя (RLS) |

Зависимости: `get_current_user`, `require_approved_user` (для заказов в 3.5), `get_rls_db`.  
Миграция `20260515_0005` — таблица `refresh_tokens`.

### Catalog (3.3)

| Метод | Путь | Query (AND) |
|-------|------|-------------|
| GET | `/api/v1/catalog` | `category_id`, `q` (контракт); также `color_name`, `country`, `price_min`/`price_max`, `is_hit`, `is_new`, `growth_cm_*`, `limit`, `offset` |
| GET | `/api/v1/catalog/{product_id}` | — |

Публичный каталог (без Bearer). Ответ — `Product` из OpenAPI.

### Корзина (3.4, client-only R1)

По `documentation/03_integration/06_backend_endpoints_catalog.md`: корзина в **Zustand** на frontend; снимок цен в `items[].price_rub` при `POST /api/v1/orders`. Отдельного `POST /cart` в OpenAPI v1 нет.

### Orders (3.5)

| Метод | Путь | Назначение |
|-------|------|------------|
| POST | `/api/v1/orders` | Checkout → `sent_to_manager` (regular) или `preorder`; обязательны `delivery_date`, `delivery_slot`; `Idempotency-Key` |
| GET | `/api/v1/orders` | Список (RLS) |
| GET | `/api/v1/orders/{id}` | Детали |
| GET | `/api/v1/orders/{id}/manager-contact` | Мессенджеры менеджера |
| PATCH | `/api/v1/orders/{id}/status` | Переходы по `status_transition_matrix.md` (409 после lock) |

Требуется одобренный пользователь. Миграция `20260515_0006` — `idempotency_keys`.

### Transit / preorder (3.6)

| Метод | Путь | Назначение |
|-------|------|------------|
| GET | `/api/v1/catalog/transit` | Цветы в пути (Bearer, одобренный user) |
| — | `GET /catalog` | Поле `in_transit: true` у товаров с активным `product_transit` |
| POST | `/api/v1/orders` | `items[].is_preorder: true` → `order_type=preorder`, `status=preorder`, `transit_id` |

### Ошибки (3.7)

Единый envelope: `request_id`, `error_code`, `subcode`, `message` (+ `recovery_hint`, `details`).  
Обработчики: `ApiException`, Pydantic 422, HTTP, 500 + лог. Заголовок `X-Request-ID` на всех ответах.

### Smoke (3.8)

```bash
pytest app/tests/test_smoke_flow.py -q
python scripts/smoke_api.py
```

Ожидание: менее 60 с, локальная БД с seed (`alembic upgrade head` + `run_seed.py`).

```bash
cd site/backend
.venv\Scripts\activate
pip install -r requirements-dev.txt
copy .env.example .env   # DATABASE_URL
alembic upgrade head
python scripts/seed_ci_minimal.py   # или seed_dev_data.py при наличии XLSX
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
ruff check app
pytest app/tests -q
```

**CI без XLSX:** `scripts/seed_ci_minimal.py` · **Линтер:** `ruff check app` (см. `pyproject.toml`).

| URL | Назначение |
|-----|------------|
| http://127.0.0.1:8000/health | Health + проверка PostgreSQL |
| http://127.0.0.1:8000/docs | Swagger (контракт v1) |
| http://127.0.0.1:8000/openapi.json | Схема из yaml |

Структура `app/` — по `documentation/03_integration/06_backend_architecture_fastapi.md` (`api/v1`, `services`, `domain`, `repositories`, `integrations`, `security`, `observability`).

## Миграции (development-plan 2.2)

**Инструмент:** Alembic + SQLAlchemy 2.x  
**Путь:** `site/backend/alembic/versions/`  
**Канон:** `documentation/05_appendix/dbdiagram_schema.dbml`, `project/database/SCHEMA_RECONCILIATION.md`

```bash
cd site/backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
alembic upgrade head
alembic downgrade base
```

**Ревизии:** `20260515_0001` (схема), `20260515_0002` (RLS), `20260515_0003` (`sva_api`), `20260515_0004` (`color_name`, `country`), `20260515_0005` (`refresh_tokens`), `20260515_0006` (`idempotency_keys`). Таблицы `carts` в R1 не создаются (корзина на клиенте).

## Сиды dev (development-plan 2.4)

```bash
cd site/backend
python -m alembic upgrade head
python ../project/database/scripts/run_seed.py
python ../project/database/scripts/verify_seed_catalog.py
```

| | |
|---|---|
| Логин | `demo` |
| Пароль | `SvaDemo_2026!` |
| Клиент | `seed-client-demo` (ООО Демо Флора) |

**Только dev/staging.** 8 категорий (§2.1 page structure), 16 товаров, цены/остатки, 2 transit. Повторный `run_seed.py` идемпотентен. API каталога — фаза 3; до него проверка через `verify_seed_catalog.py`.

## RLS (development-plan 2.3)

Политики в `alembic/versions/sql/002_rls_policies.up.sql`. Сессия API задаёт пользователя:

```sql
SET LOCAL app.current_user_id = '<uuid>';
```

Функция `app_current_user_id()` читает эту настройку. Изоляция по `user_client_links` → `clients` → `orders` / `order_items` / `order_status_history`.

| Роль / режим | Поведение |
|---|---|
| `postgres` | Миграции Alembic; **обходит RLS** (`BYPASSRLS`), даже при `FORCE ROW LEVEL SECURITY`. |
| `sva_api` | Dev-login API без `BYPASSRLS`; в сессии `SET LOCAL app.current_user_id`. Пароль dev: см. `003_api_role.up.sql`. |
| `sva_app` (NOLOGIN) | Группа прав для `sva_api`. |
| Sync / batch (1С) | Отдельный login с `BYPASSRLS` — не `sva_api`; зафиксировать в prod runbook. |

Тест изоляции (ожидает 1 / 1 / 0):

```bash
python project/database/scripts/run_rls_test.py
# или: psql ... -f project/database/scripts/test_rls_isolation.sql
```
