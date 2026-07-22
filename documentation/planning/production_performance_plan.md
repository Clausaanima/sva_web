# План производительности и кэша SVA Web (production-ready)

**Статус:** черновик для исполнения
**Дата:** 2026-07-22
**Цель:** сайт в проде отвечает быстро и **предсказуемо**; пользователь никогда не видит устаревшие/выдуманные данные и не ждёт слишком долго.

**Источники истины:**
- [`ADR-010_data_cache_policy.md`](../02_architecture/ADR-010_data_cache_policy.md) — политика кэша (**остатки не кэшируем**)
- [`20_production_infrastructure_decision.md`](../04_operations/20_production_infrastructure_decision.md) — топология Yandex Cloud, чеклист **INF-01…INF-12**
- [`13_development_standards.md`](../04_operations/13_development_standards.md) §4.6 — TTL клиента
- [`remaining_tasks_execution_plan.md`](remaining_tasks_execution_plan.md) — общая дорожная карта

---

## 0. Инварианты (не нарушать)

- **Остатки (stock) и цены на checkout не кэшируются** нигде (Redis/HTTP) — только из БД (ADR-010 §3, класс C/D/F).
- **Managed Redis / PgBouncer / Kubernetes — Phase 2**, не сейчас (doc 20 §6). Redis — только в Docker на App VPS.
- **Не поднимаем клиентские `staleTime` ради «свежести»** — вместо этого чиним честность интерфейса.
- Все изменения проходят quality gates (§6) и, при правках `site/**`, `dev-restart`.

---

## 1. Текущее состояние (факты аудита)

| Зона | Готово | Проблема |
|------|--------|----------|
| Redis | Есть; кэш facets(300с)/FAQ/stats/banners/seasonality/home-stock; purge при импорте 1С | Rate limit **in-process** (INF-12 не выполнен); scope=transit — 4 обращения к БД на запрос |
| Клиентский кэш | TanStack Query + Next fetch, единый `cache-policy.ts` (ADR-010) | Копирайт «в реальном времени» ⟂ кэшу; заглушки на главной |
| Каталог | Виртуализация, фильтры в URL, ETag/304 на facets | Нет скелетонов `catalog/`, `catalog/[id]`; тяжёлый SQL (count+list) |
| БД | trgm/GIN + перф-индексы (011) | Нет индексов на ряде FK; поиск не использует GIN |
| API runtime | Dockerfile, healthcheck | **1 воркер uvicorn**; пул БД по умолчанию |
| nginx | TLS, HSTS, media 7д | **Нет gzip/brotli**, нет таймаутов, `proxy_cache_valid` без зоны |
| Наблюдаемость | Prometheus-счётчики, кэш-метрики | `/metrics` = 404 в проде; нет логов медленных запросов |

---

## 2. Карта «где пользователь видит не то / ждёт долго»

| Этап | Симптом | Место | Блок плана |
|------|---------|-------|------------|
| Главная — остатки | Захардкоженные товары-заглушки | `home-land-stock.tsx` | P1-5 |
| Главная — hero | «Остатки в реальном времени» ⟂ кэш 5–10 мин | `home-hero.tsx` | P1-6 |
| Главная — баннеры | Префетч впустую, не передаётся в UI | `home-view.tsx` | P1-7 |
| Каталог/PDP — вход | Общий спиннер вместо скелетона (CLS) | нет `catalog/loading.tsx` | P1-7 |
| Каталог — hero LCP | `<img>` без `priority` | `home-land-hero.tsx` | P1-8 |
| Транзит | Холодный клиент + вспышка auth; 4 запроса к БД/req | `transit/page.tsx`, `catalog_access.py` | P1-9 / P2-14 |
| Нагрузка | Очередь/долгий отклик | 1 воркер, пул БД | P0-1 / P0-2 |
| JSON API | Тяжёлый несжатый ответ | nginx | P0-3 |
| Заказ | N запросов на строку | `orders_service.py` | P2-12 |
| Список заказов | Без пагинации | `orders.py` | P2-13 |
| Прод | «Слепота» по метрикам | `/metrics` off | P3-15 |

---

## 3. Блок P0 — прод держит нагрузку и отвечает быстро (INF-12, INF-03)

### P0-1. Несколько воркеров API (gunicorn + uvicorn workers)

- [ ] Добавить `gunicorn>=23,<24` в `site/backend/requirements.txt`.
- [ ] Перевести запуск с одиночного `uvicorn` на gunicorn с uvicorn-воркерами.
- [ ] Число воркеров вынести в env (`WEB_CONCURRENCY`), дефолт `2×CPU+1`.

**Причина:** `docker-entrypoint.sh` запускает один процесс — это узкое горло на 200–400 одновременных (doc 20 §1). Документация прямо предписывает gunicorn (doc 20 §3.1, INF-12).

`site/backend/docker-entrypoint.sh` — заменить последнюю строку:

```sh
echo "Starting API..."
exec gunicorn app.main:app \
  --worker-class uvicorn.workers.UvicornWorker \
  --workers "${WEB_CONCURRENCY:-3}" \
  --bind 0.0.0.0:8000 \
  --timeout "${GUNICORN_TIMEOUT:-60}" \
  --graceful-timeout 30 \
  --keep-alive 5 \
  --access-logfile - --error-logfile -
```

> `sync-worker` использует тот же образ, но свой `command` (file watcher) — его не трогаем.

**Done:** под нагрузочным прогоном каталога/PDP p95 не деградирует линейно; `docker compose logs api` показывает N воркеров.

---

### P0-2. Настройка пула соединений к БД

- [ ] Явные `pool_size` / `max_overflow` / `pool_recycle` для обоих движков.
- [ ] `statement_timeout` через `connect_args.options` (защита от зависших запросов).
- [ ] Значения из env; согласовать суммарный лимит с тарифом Managed PG.

**Причина:** `database.py` создаёт два движка (admin + api) на дефолте SQLAlchemy (5+10 каждый). При gunicorn с N воркерами коннекты умножаются: `N × 2 × (pool+overflow)` — легко упереться в лимит кластера (порт 6432 — их пулер).

Добавить в `app/core/config.py` (`Settings`):

```python
    # Пул БД (на процесс/воркер). Итог: workers × 2 движка × (size+overflow).
    db_pool_size: int = 5
    db_max_overflow: int = 5
    db_pool_recycle_sec: int = 1800
    db_statement_timeout_ms: int = 15000
```

Использовать в обоих `create_engine` (`app/core/database.py`):

```python
    settings = get_settings()
    _api_engine = create_engine(
        _engine_url(settings.api_database_url),
        pool_pre_ping=True,
        pool_size=settings.db_pool_size,
        max_overflow=settings.db_max_overflow,
        pool_recycle=settings.db_pool_recycle_sec,
        connect_args={
            "connect_timeout": 5,
            "options": f"-c statement_timeout={settings.db_statement_timeout_ms}",
        },
    )
```

**Расчёт лимита:** при `WEB_CONCURRENCY=3`, `pool_size=5`, `max_overflow=5` → до `3 × 2 × 10 = 60` коннектов. Свериться с `max_connections` кластера PG.

**Done:** под нагрузкой нет `too many connections`; зависший запрос обрывается по `statement_timeout`.

---

### P0-3. nginx: сжатие, таймауты, рабочий media-cache (INF-05)

- [ ] Включить `gzip` (минимум) для JSON/HTML/CSS/JS/SVG.
- [ ] Проставить `proxy_read_timeout` / `proxy_connect_timeout` / `send_timeout`.
- [ ] Починить кэш `/media/catalog/`: объявить зону `proxy_cache_path` (сейчас `proxy_cache_valid` без зоны — не работает).

**Причина:** `deploy/nginx/svabot.ru.conf` не сжимает ответы (JSON каталога едет несжатым), не ограничивает ожидание (зависший бэкенд держит клиента), а media-cache фактически выключен.

`deploy/nginx/svabot.ru.conf` — в `http`-контекст (или отдельный `conf.d`):

```nginx
gzip on;
gzip_comp_level 5;
gzip_min_length 1024;
gzip_proxied any;
gzip_types application/json application/javascript text/css text/plain image/svg+xml;

proxy_cache_path /var/cache/nginx/media levels=1:2 keys_zone=media_cache:10m max_size=1g inactive=7d;
```

В `location /api/v1/` и `location /` добавить:

```nginx
    proxy_connect_timeout 5s;
    proxy_send_timeout 60s;
    proxy_read_timeout 60s;
```

В `location /media/catalog/`:

```nginx
    proxy_cache media_cache;
    proxy_cache_valid 200 7d;
    add_header Cache-Control "public, max-age=604800";
    add_header X-Cache-Status $upstream_cache_status;
```

> В prod фото — на Object Storage + CDN (doc 20 §3.3), поэтому `/media/catalog/` актуален для dev/staging и fallback. Основной выигрыш P0-3 — gzip + таймауты.

**Done:** `Content-Encoding: gzip` на ответах API; при падении бэка клиент получает ошибку за ≤60с, а не висит.

---

### P0-4. Лимиты ресурсов и healthcheck в compose (INF-03)

- [ ] Добавить `mem_limit`/`cpus` (или `deploy.resources`) для `api`, `web`, `redis`, `sync-worker`.
- [ ] Добавить healthcheck для `sync-worker`.

**Причина:** в `docker-compose.prod.yml` нет лимитов — утечка в одном сервисе положит всю VM; у `sync-worker` нет healthcheck.

**Done:** ни один контейнер не может исчерпать RAM/CPU всей VM; статус `sync-worker` виден в `docker ps`.

---

## 4. Блок P1 — пользователь не видит заведомо неверное (frontend-честность)

### P1-5. Блок «Сегодня на складе» — НЕ ТРОГАЕМ (решение владельца, 2026-07-22)

- [x] **Отменено.** Блок `HomeLandStock` — ручная подборка, управляемая через админку (CMS home-stock). Статический `LAND_STOCK` — временный fallback до наполнения через админку. Владелец решил оставить как есть.

**Примечание:** фото гортензии у пионов в fallback (`LAND_STOCK`) — косметика, при желании правится отдельно; в рамках hardening не трогаем.

### P1-6. «Остатки в реальном времени» — ОСТАВЛЯЕМ (решение владельца, 2026-07-22)

- [x] **Отменено.** Формулировку hero (`LAND_HERO.intro`) оставляем как есть по решению владельца. Правка была применена и откачена обратно.

**Обоснование допустимости:** остатки синхронизируются из 1С каждые ~3–5 с в БД; клиентский кэш каталога (5–10 мин) не отменяет проверку остатка/цены на checkout (ADR-010). Формулировка признана приемлемой владельцем.
**Done:** без изменений; решение зафиксировано.

### P1-7. Скелетоны каталога/PDP + починка баннеров

- [ ] `site/frontend/src/app/(shop)/catalog/loading.tsx` — скелетон сетки.
- [ ] `site/frontend/src/app/(shop)/catalog/[id]/loading.tsx` — скелетон карточки товара.
- [ ] `HomeView`: принять и передать `initialBanners` (сейчас префетч на сервере впустую).

**Причина:** сейчас наследуется общий `(shop)/loading.tsx` → скачок layout (CLS); баннеры префетчатся, но не используются.
**Done:** при переходе виден профильный скелетон; префетч баннеров не пропадает.

### P1-8. LCP-hero через next/image

- [ ] `home-land-hero.tsx`: `<img>` → `next/image` с `priority`.

**Причина:** нативный `<img>` без приоритета бьёт по LCP (Core Web Vitals).
**Done:** hero грузится приоритетно; LCP улучшается в Lighthouse.

### P1-9. SSR-префетч транзита — НЕ ТРЕБУЕТСЯ (решение владельца, 2026-07-22)

- [x] **Закрыто без правок кода.** `CatalogView` для `scope=transit` уже рендерит `CatalogSkeleton` — пустого экрана нет. Настоящий SSR приватных B2B-данных противоречит ADR-011 (BFF), требует security-review и даёт пренебрежимую выгоду. При необходимости — отдельная задача.

**Done:** без изменений; решение зафиксировано.

---

## 5. Блок P2 — ускорить тяжёлые запросы и точечно расширить Redis

### P2-10. Недостающие индексы

- [ ] Миграция Alembic: `product_transit(link_id)`, `order_items(transit_id)`, `product_characteristic_links(product_id)`, `orders(client_id, created_at DESC)`.
- [ ] Тест-сторож по образцу `app/tests/test_catalog_indexes.py`.

**Причина:** эти FK часто фильтруются в каталоге/транзите/заказах, индексов нет → seq scan.
**Done:** `EXPLAIN` показывает index scan на этих путях.

### P2-11. Поиск и GIN trgm

- [ ] Привести поиск в соответствие с индексом: либо `%`/`similarity()` по `name`, либо функциональный индекс под нормализованное выражение из `catalog_search.py`.

**Причина:** GIN-индекс на `products.name` есть, но поиск использует `position()` по нормализованному выражению → индекс не работает.
**Done:** поиск по названию идёт по индексу (проверка `EXPLAIN`).

### P2-12. Пакетная валидация создания заказа

- [ ] Собрать все `link_id` и проверить цены/наличие одним–двумя запросами вместо цикла.

**Причина:** `orders_service.create_order` делает N запросов на строку — задержка на самом ответственном шаге. Цена/остаток по-прежнему из БД (ADR-010).
**Done:** число запросов не растёт линейно от числа строк корзины.

### P2-13. Пагинация списка заказов

- [ ] OpenAPI → backend → `npm run generate:api`: `limit`/`offset` (или cursor) для `GET /orders`.
- [ ] Индекс `orders(client_id, created_at DESC)` (см. P2-10).

**Причина:** `list_orders` без `LIMIT/OFFSET` — растёт и тормозит у активных B2B.
**Done:** ответ ограничен страницей.

### P2-14. Точечное расширение Redis (без остатков) + rate limit (INF-12)

- [ ] Кэшировать resolve сессии/claims для `?scope=transit` (убрать 4 обращения к БД на запрос каталога).
- [ ] Перенести rate limiting из in-process в Redis (единый лимит на все воркеры).
- [ ] Рассмотреть кэш `/meta/company/managers` и метаданных PDP (без stock/price).

**Причина:** при нескольких воркерах (P0-1) in-process лимит «размывается»; scope=transit дорого резолвит юзера.
**Done:** лимит един для всех воркеров; остатки/цены не закэшированы нигде; hit-rate виден в метриках.

---

## 6. Блок P3 — видеть, что тормозит (INF-10)

### P3-15. Метрики и логи медленных запросов ✅

- [x] Открыть `GET /metrics` за авторизацией/whitelist (сейчас 404 в проде).
- [x] Логировать медленные SQL/эндпоинты (порог, например, >500мс) с `request_id`.
- [x] Подключить `GET /health` к аптайм-мониторингу (INF-10).

**Причина:** в проде нет видимости p95 и Redis hit-rate.
**Done:** видно p95 по эндпоинтам и HIT/MISS/BYPASS Redis; приходят алерты по `/health`.

**Реализовано:**
- `METRICS_TOKEN` автогенерируется в `deploy-prod.ps1` (аналогично JWT_SECRET_KEY); требуется как `Authorization: Bearer <token>`.
- `HttpMetricsMiddleware` логирует `SLOW_REQUEST` при превышении `SLOW_REQUEST_THRESHOLD_MS` (500 мс).
- SQLAlchemy event listener логирует `SLOW_SQL` при превышении `SLOW_SQL_THRESHOLD_MS` (500 мс) на обоих движках.
- `scripts/healthcheck-cron.sh` — cron-скрипт на сервере, каждую минуту проверяет `/health`, при сбое шлёт письмо. Устанавливается автоматически при деплое.

---

## 7. Последовательность и оценка

| Неделя | Фокус | Пункты | Выход |
|--------|-------|--------|-------|
| 1 | Инфра + наблюдаемость | P0-1…P0-4, P3-15 | Прод держит нагрузку; видно метрики |
| 2 | Честность фронта | P1-5…P1-9 | «Не видим не то»; лучше CLS/LCP |
| 3 | Запросы + Redis | P2-10…P2-14 | Быстрые тяжёлые пути |

**Оценка:** ~2–3 недели при 1 backend + 1 frontend (частично параллельно).

**Привязка к INF-*:** P0-1/P2-14 → **INF-12**; P0-3 → **INF-05**; P0-4 → **INF-03**; P3-15 → **INF-10**. Обновить статусы в [`20_production_infrastructure_decision.md`](../04_operations/20_production_infrastructure_decision.md) §7 по мере закрытия.

---

## 8. Quality gates (каждый пункт)

```bash
# backend
cd site/backend && ruff check app && set SVA_SKIP_INTEGRATION=1&& pytest app/tests -q

# frontend
cd site/frontend && npm run lint && npm run test

# после site/**
cd C:\webSva && .\scripts\dev-restart.ps1

# нагрузка (до/после P0)
# прогон каталога/PDP: p95, число коннектов PG, gzip на ответах
```

---

## 10. Блок H — Production-hardening (корректность, UX-зрелость, «нейрослоп»)

> Отдельный блок по аудиту 2026-07-22. Это НЕ про скорость, а про доверие и качество: перепродажа, дубли заказов, деньги, SEO, a11y, следы генерации.
> **Пересечение с дорожной картой:** безопасность частично уже в [`remaining_tasks_execution_plan.md`](remaining_tasks_execution_plan.md) — H3-3 ⊂ P.27, H3-2 ⊂ 12.9, H3-4 ⊂ P.28. Здесь — только то, чего там нет, либо уточнения. **Перед стартом сверить с PROGRESS, чтобы не дублировать.**

### Классификация severity

| Severity | Значение |
|----------|----------|
| **BLOCKER** | Потеря денег/доверия. Делать до открытого прода. |
| **IMPORTANT** | Частые жалобы или скрытый риск. |
| **POLISH** | Косметика/техдолг. |

---

### H0 — BLOCKER: корректность заказов и денег

#### H0-1. Перепродажа остатка (oversell) — атомарное резервирование

- [ ] Обернуть проверку наличия и вставку строк заказа в атомарную операцию с блокировкой.
- [ ] Добавить тест на конкуренцию (два параллельных `POST /orders` на последний товар → один успех, один `OUT_OF_STOCK`).

**Проблема:** `orders_service.create_order` делает `SELECT` наличия, потом (позже, в той же транзакции) `INSERT` строк — **без блокировки**. Остаток `product_stocks` при заказе не уменьшается (только 1С-sync). Два параллельных заказа проходят проверку оба → oversell.
Файлы: `app/services/orders_service.py` (проверки `item.quantity > stock`, транзитный `available_quantity`), `app/repositories/orders.py` (`get_stock_for_link`, транзитные подсчёты).

**Как делать (минимально инвазивно, «чтобы не сломать»):**
Не переписывать модель остатков (её ведёт 1С). Сериализовать конкурентные создания заказа через **advisory-lock по `link_id`** внутри той же транзакции `_db`, ДО подсчёта доступного количества:

```python
# app/services/orders_service.py — в начале блока валидации позиций,
# после открытия транзакции _db и ДО чтения наличия/booked_qty.
# Блокируем детерминированно (сортировка) — защита от deadlock при пересечении корзин.
for link_id in sorted({item.link_id for item in body.items}, key=str):
    self._repo.advisory_xact_lock(link_id)
```

```python
# app/repositories/orders.py
def advisory_xact_lock(self, link_id: UUID) -> None:
    # hashtext() -> int для pg_advisory_xact_lock; снимается автоматически на commit/rollback.
    self._db.execute(
        text("SELECT pg_advisory_xact_lock(hashtext(:k))"),
        {"k": f"order-link:{link_id}"},
    )
```

После этого `available = transit_quantity - SUM(order_items booked)` считается уже под локом, и параллельный заказ ждёт коммита первого.

**Предохранители:**
- Лок — `xact` (транзакционный), снимается на commit/rollback сам → не будет «залипших» локов.
- Сортировка `link_id` обязательна — иначе взаимоблокировка двух корзин с общими товарами.
- Не увеличивает число запросов на строку критично (один вызов на уникальный `link_id`).
- НЕ трогаем `product_stocks` (инвариант: остатки ведёт 1С).

**Done:** новый тест конкуренции зелёный; ручной прогон двух параллельных заказов не даёт двух успехов на 1 шт.

#### H0-2. Дубли заказов — идемпотентность в одной транзакции

- [ ] Сделать запись ключа идемпотентности частью транзакции создания заказа (не отдельный `admin_db` commit после).
- [ ] Уникальный индекс на `(user_id, idempotency_key)`; конфликт → вернуть существующий `order_id`.
- [ ] Тест на конкурентный повтор с одним ключом.

**Проблема:** `Idempotency-Key` необязателен (двойной клик = 2 заказа), а при наличии ключа он пишется ПОСЛЕ `self._db.commit()` и в ДРУГОЙ сессии `self._admin_db` → гонка TOCTOU (`orders_service.py` строки ~326–333, ~552–555).

**Как делать («чтобы не сломать» контракт):**
- Оставить ключ технически необязательным в OpenAPI (фронт checkout его уже шлёт — `checkout-view.tsx`), но:
- Вставлять ключ в ту же транзакцию `_db`, что и заказ, до `commit()`:

```python
# внутри той же _db-транзакции, сразу после формирования order_id и вставки строк:
if idempotency_key:
    inserted = self._repo.try_store_idempotency(user.id, idempotency_key, order_id)
    if not inserted:
        # параллельный/повторный запрос уже создал заказ с этим ключом
        self._db.rollback()
        existing = self._repo.get_idempotent_order_id(user.id, idempotency_key)
        return self._build_existing_response(existing)
self._db.commit()
```

```sql
-- миграция: перенести/создать таблицу idempotency в той же БД, что и orders (не admin-only),
-- чтобы запись шла в одной транзакции с заказом.
CREATE UNIQUE INDEX IF NOT EXISTS idempotency_keys_user_key_uidx
    ON idempotency_keys (user_id, idempotency_key);
```

**Предохранители:**
- Ключ и заказ — одна транзакция → нет окна между commit заказа и записью ключа.
- `try_store_idempotency` = `INSERT … ON CONFLICT DO NOTHING RETURNING` → `None` при конфликте.
- Если сейчас таблица idempotency живёт на `admin_db` — миграцию делать аккуратно: проверить, что `sva_api` роль имеет права на неё (RLS/grants), иначе запись из `_db` упадёт. Это ключевой риск — проверить до внедрения.

**Done:** двойной submit и параллельный повтор с одним ключом дают ровно один заказ.

#### H0-3. Деньги: `Decimal` вместо `float`

- [ ] Money-поля в Pydantic-схемах → `Decimal` (условно, см. предохранители).
- [ ] Убрать `::float` касты в repositories для денежных полей → возвращать `Decimal`/строку.
- [ ] Все суммы (`final_amount_rub`, построчно) считать в `Decimal` или в SQL (`NUMERIC`).
- [ ] Сравнение цен: `Decimal` quantize до 2 знаков вместо `round(float, 2)`.

**Проблема:** БД хранит `NUMERIC(12,2)`, но слой Python везде `float` → накопление ошибок копеек, ложные `PRICE_MISMATCH`, расхождения при сверке с 1С.
Файлы: `schemas/orders.py`, `repositories/orders.py` (`::float AS price_rub`), `orders_service.py`, `catalog_service.py`, `domain/transit_shipments.py`, `purchase_stats_service.py`.

**Как делать поэтапно («чтобы не сломать» фронт и контракт):**
1. **Сначала бэкенд-математика**, не меняя JSON-формат: считать в `Decimal`, наружу отдавать число. Pydantic v2 сериализует `Decimal` в JSON-число — для клиента формат не меняется, `generate:api` не ломается (типы остаются `number`).
2. Заменить в repositories `::float` → `::numeric` (или без каста) и парсить в `Decimal` в маппинге.
3. Сравнение: `Decimal(str(client)).quantize(Decimal("0.01")) == server.quantize(Decimal("0.01"))`.
4. **НЕ** менять тип в OpenAPI на string без отдельного согласования (это сломает фронтовые расчёты/формат). Оставить `number`.

**Предохранители:**
- Делать модуль за модулем (сначала orders — самое критичное), после каждого — `pytest` + сверка сумм в `test_orders.py`.
- Проверить, что `float(...)` не остался в сравнении цены — иначе смысл теряется.
- Транзитные и каталожные суммы — отдельным шагом, т.к. затрагивают `catalog_service` (много вызовов).

**Done:** ни одного `float(` на денежных путях orders; суммы бьются копейка-в-копейку; тесты зелёные.

#### H0-4. `/health` отдаёт 503 при недоступной БД

- [ ] `GET /health`: при `db_ok == False` возвращать HTTP **503**, а не 200.
- [ ] Добавить ping Redis (если `REDIS_URL` задан) — деградация кэша в статус, но не в 503 (кэш опционален, BYPASS допустим).
- [ ] `check_database()` — логировать ошибку (`logger.warning(..., exc_info=True)`), не молчать.

**Проблема:** `api/health.py` всегда 200 → балансировщик/оркестратор не выведет мёртвый инстанс из ротации; Redis не проверяется; `check_database` глотает исключение без лога (`core/database.py`).

**Как делать («чтобы не сломать» оркестрацию):**
```python
from fastapi import Response
@router.get("/health")
def health(response: Response) -> dict:
    db_ok = check_database()
    if not db_ok:
        response.status_code = 503
    return {"status": "ok" if db_ok else "degraded", "database": "ok" if db_ok else "error"}
```

**Предохранители:**
- Убедиться, что nginx `location /health` не переопределяет код и не кэширует.
- Redis-статус — отдельное поле, **не** влияет на 503 (иначе падение опционального кэша уронит весь прод — противоречит ADR-010 «BYPASS допустим»).
- Проверить healthcheck в `docker-compose.prod.yml` — он бьёт в `/health`; при 503 контейнер станет unhealthy — это желаемое поведение, но убедиться, что стартовый `start_period: 90s` достаточен.

**Done:** при остановленной БД `/health` = 503; при живой = 200; Redis-статус виден отдельно.

---

### H1 — IMPORTANT: зрелость UX (жалобы пользователей)

#### H1-1. Обратная связь на действия (тосты / aria-live)

- [ ] Ввести единый механизм уведомлений (лёгкий: `aria-live`-регион или sonner) для «добавлено в корзину», «сохранено», ошибок админки.
- [ ] Озвучивать добавление в корзину не только сменой текста кнопки.

**Проблема:** добавление в корзину «молчит» (только текст кнопки `use-product-card-cart.tsx`, `quantity-buy-bar.tsx`); на мобильном легко не заметить. Нет глобального паттерна подтверждения.
**Предохранитель:** не добавлять тяжёлую зависимость без нужды — достаточно `role="status"`/`aria-live="polite"` контейнера в `AppShell`. Не спамить тостами при каждом `+/−` количества (только на первое добавление).
**Done:** после add-to-cart есть заметное и озвучиваемое подтверждение.

#### H1-2. SEO-минимум для витрины

- [ ] `src/app/robots.ts` (запретить `/admin`, `/api`, `/checkout`, auth; разрешить каталог).
- [ ] `src/app/sitemap.ts` (главная, каталог, PDP по активным товарам, legal).
- [ ] `metadataBase` в `src/app/layout.tsx`.
- [ ] Open Graph/Twitter в корневых метаданных + per-route `generateMetadata` (каталог, PDP с OG-картинкой).
- [ ] JSON-LD `Product` на PDP, `Organization` на главной, `BreadcrumbList`.
- [ ] `robots: { index: false }` на `(admin)` и `(auth)` layout.
- [ ] Canonical на каталоге (без query-параметров фильтров).

**Проблема:** нет `robots`/`sitemap`/`metadataBase`/OG/JSON-LD; у большинства страниц один общий title; админка/логин потенциально индексируются.
**Предохранитель:** sitemap для PDP строить из активных товаров через существующий API/БД, с лимитом и ревалидацией (не генерировать миллионы URL синхронно); canonical для каталога — только базовый путь, чтобы не плодить дубли по фильтрам.
**Done:** `/robots.txt` и `/sitemap.xml` валидны; PDP отдаёт корректный OG + Product JSON-LD; staff-страницы `noindex`.

#### H1-3. Доступность (a11y) — фокус, landmarks, alt

- [ ] Единый доступный диалог (перевести самописные шторки/модалки на Radix Dialog/Sheet **или** добавить focus-trap + возврат фокуса + `Escape`).
- [ ] `<main id="main">` во всех страницах (обернуть children в `AppShell`) + skip-to-content ссылка.
- [ ] Осмысленный `alt` (название товара) для картинок в корзине и на главной; сейчас `alt=""`.
- [ ] Cookie-баннер: `aria-modal="true"` + focus-trap.

**Проблема:** модалки без focus-trap (`filters-mobile-sheet`, `variant-quick-add-sheet`, `admin-confirm-dialog`, lightbox); нет `<main>`/skip-link; `alt=""` в `product-card`/`cart-line-row`/`home-land-stock`.
**Предохранитель:** если внедряется Radix — делать по одному компоненту, проверяя визуал (стили шторок этальонные, легко сломать раскладку). `<main>` добавлять один раз в `AppShell`, а не дублировать в страницах (иначе два landmarks).
**Done:** axe/линтер a11y без critical; Tab не уходит за модалку; скринридер читает названия товаров.

#### H1-4. Пагинация списка заказов
Уже покрыто **P2-13**. Здесь только отметка: закрыть вместе с H1 как часть UX-зрелости (у активного B2B список растёт).

#### H1-5. Утечка сырых ошибок и общий «Что-то пошло не так»

- [ ] В админ-вью не показывать `e.message` из API напрямую (`platform-staff-view.tsx`, `platform-ops-view.tsx`) — маппить в понятный текст.
- [ ] Пройтись по `ErrorState` без `title` — задать доменные заголовки вместо дефолта.

**Предохранитель:** не прятать `request_id` — он полезен пользователю для поддержки; прятать только технический текст/стек.
**Done:** нет сырых API-строк в UI; ошибки конкретные.

#### H1-6. «Зависания», лишние подгрузки на скролл/клик, мёртвый код

> Симптом «на каждый скролл/клик что-то грузится, будто много мёртвого кода» — типичная болезнь быстро сгенерированных SPA. У нас каталог уже виртуализирован (PR-7), но ряд источников джанка не закрыт.

- [ ] **Отключить рефетч на фокус окна там, где он не нужен.** Сейчас в `Providers` не задан `refetchOnWindowFocus` → TanStack v5 по умолчанию `true`: любой возврат во вкладку рефетчит все «протухшие» запросы (заказы 30с, профиль 60с — заметно «мигает»/грузит). Задать глобально в `makeQueryClient()`:

```ts
// site/frontend/src/lib/query/make-query-client.ts (defaultOptions.queries)
refetchOnWindowFocus: false,
refetchOnReconnect: true,
```

  Оставить точечные `refetchOnMount`/ручной `refetch` там, где свежесть реально нужна (транзит, после мутаций).

- [ ] **Профилировать лишние ре-рендеры** тяжёлых списков (каталог, корзина). Проверить, что карточки (`ProductCard`, строки корзины) обёрнуты в `memo`, а колбэки/данные не пересоздаются на каждый рендер родителя (стабильные `useCallback`/`useMemo`, стабильные ключи). Инструмент: React DevTools Profiler / `profiling-performance` skill.

- [ ] **Не грузить 200 карточек разом без нужды.** Сейчас grid тянет `CATALOG_GRID_FETCH_LIMIT=200` одним запросом. Оценить переход на подгрузку окнами (или меньший первый батч + догрузка при приближении к концу списка) — виртуализация рендерит мало DOM, но сеть/парсинг 200 объектов бьют по первому отклику на слабых устройствах.

- [ ] **Удалить мёртвый код из бандла** (пересекается с H2): orphan-компоненты (`HomeValues`, `HomeBannersSection`, `HomeNewsSection`), deprecated-обёртки, `page-placeholder`, dev-бейдж `api-health-badge`. После удаления — замерить бандл (`next build` → размеры маршрутов) до/после.

- [ ] **Проверить дубли запросов.** На главной баннеры префетчатся и выбрасываются (см. P1-7); транзит — холодный клиент + `refetchOnMount`. Свести к одному источнику данных на секцию. Инструмент: `network-request-auditing` skill (аудит fetch/XHR на дубли и лишние вызовы).

**Причина:** ощущение «тормозов» и «мёртвого кода» = рефетч-на-фокус + ре-рендеры больших списков + вес неиспользуемого кода + дубли запросов.

**Предохранители («чтобы не сломать»):**
- `refetchOnWindowFocus: false` глобально — но **сохранить** свежесть критичных данных: после создания заказа уже есть `invalidateQueries(orders)`; для транзита/остатков оставить явный `refetchOnMount`. Проверить, что после оформления заказа список заказов обновляется (иначе пользователь не увидит новый заказ).
- `memo` добавлять только после замера профайлером — преждевременная мемоизация с нестабильными пропсами бесполезна и усложняет код.
- Смену `CATALOG_GRID_FETCH_LIMIT` согласовать с виртуализацией и пустыми состояниями (`!isPlaceholderData`) — не сломать «Ничего не нашли».
- Удаление компонентов — только после `rg` по импортам (в т.ч. динамическим).

**Done:** возврат во вкладку не вызывает волну рефетчей; Profiler не показывает лишних ре-рендеров списков; бандл маршрутов уменьшился после удаления мёртвого кода; в Network нет дублирующих вызовов на секцию.

---

### H2 — IMPORTANT: чистка «нейрослопа» и следов генерации

- [x] Удалить комментарий `макет Claude artifact` — `src/lib/home/landing-content.ts` (строка 1).
- [x] **Статистика на главной (`«3 200+ заказов»`, `«< 2 ч сборка»`, `«100% проверка»`) — оставляем как есть.** Осознанное **временное** решение владельца (плейсхолдер до подключения реальных данных). Действие: только зафиксировать статус — пометить в `landing-content.ts` коротким комментарием `// временные показатели, заменить на данные из company/stats` и вернуться при готовности API. Не удалять и не «чинить» в рамках hardening.
- [ ] ~~Исправить неправильное фото: пионы используют `hydrangea-trolley.jpg`~~ — **пропущено по решению владельца**, фото пионов оставить как есть.
- [x] Убрать показ фейковых товаров-заглушек как настоящих — закрыто в P1-5.
- [x] Удалить мёртвые компоненты: `HomeValues`, `HomeBannersSection`, `HomeNewsSection`, `PagePlaceholder`, `ApiHealthBadge`.
- [x] Заменить эмодзи-статусы `⚠`/`✓` на текст — `content-products-list-view.tsx`.

**Предохранитель:** перед удалением компонента — `rg` по импортам (некоторые «мёртвые» могут дёргаться динамически). Статистику на главной **не трогаем** (см. пункт выше — временное решение владельца); чистим только артефакты генерации и чужое фото.
**Done:** нет комментариев-артефактов и чужих фото; дерево без orphan-компонентов; статистика оставлена как временный плейсхолдер (задокументировано).

---

### H3 — IMPORTANT/POLISH: грабли новичка в бэкенде

#### H3-1. `set_rls_user` — убрать f-string из SQL (POLISH, но важно)

- [x] Заменить интерполяцию на безопасную установку GUC через `set_config`.

```python
# app/core/database.py
def set_rls_user(db: Session, user_id: UUID) -> None:
    # set_config(name, value, is_local=true) принимает bind-параметр — без f-string.
    db.execute(
        text("SELECT set_config('app.current_user_id', :uid, true)"),
        {"uid": str(user_id)},
    )
```

**Предохранитель:** семантика идентична `SET LOCAL` (третий аргумент `true` = local). Прогнать все тесты RLS (`test_client_scope.py`) — критично, это ядро изоляции данных.
**Done:** RLS-тесты зелёные; в коде нет f-string в SQL для GUC.

#### H3-2. Rate limiting в Redis (multi-worker)
Пересекается с **P2-14** и roadmap **12.9**. Отметка: при переходе на gunicorn (P0-1) in-process лимит перестаёт работать корректно → закрыть вместе с P0-1. Не дублировать задачу — вести в 12.9.

#### H3-3. Security-заголовки на бэкенде
Пересекается с roadmap **P.27 (CSP/HSTS)** и **P.28 (BFF Origin)**. Отметка: добавить проверку, что заголовки реально приходят на прод-ответах API (не только на фронте/nginx). Вести в P.27, здесь — только пункт верификации.

- [x] Сузить CORS: заменить `allow_methods=["*"]`/`allow_headers=["*"]` на явные списки — `app/main.py`.

**Предохранитель:** явные методы/заголовки должны включать всё, что реально шлёт фронт (в т.ч. `Idempotency-Key`, `X-Request-ID`, `Authorization`, `Content-Type`) — иначе сломается BFF/checkout. Свериться с `client.ts`/`backend-proxy.ts`.

#### H3-4. Гонка при refresh токена

- [ ] Обернуть revoke старого + issue нового refresh в одну транзакцию/лок.

**Проблема:** `auth_service.py` (~68–97) — параллельный refresh одним токеном может выдать два валидных.
**Предохранитель:** использовать `session_version`/условный `UPDATE … WHERE token = :old AND revoked = false RETURNING` — если 0 строк, значит токен уже использован → 401. Проверить, что нормальный refresh с одним клиентом не начнёт ложно падать.
**Done:** повторное использование одного refresh невозможно; обычный флоу не ломается.

#### H3-5. Наивные datetime

- [x] Заменить `datetime.now()` на `datetime.now(UTC)` — `orders_1c_queue_service.py` (имя файла) и прочие не-тестовые места.

**Предохранитель:** для имён файлов 1С-обмена проверить, что формат/таймзона не ломает парсинг на стороне EPF/watcher.
**Done:** нет наивных `now()` в рантайме.

#### H3-6. Миграция 017 без downgrade + идемпотентность 018

- [x] Дописать `downgrade()` и `017_invite_templates.down.sql`.
- [x] Пересмотреть `018_staff_bootstrap` — не перезаписывать `password_hash` при повторном прогоне.

**Предохранитель:** downgrade тестировать на копии, не на проде; для 018 — убедиться, что бутстрап стаффа не затрёт сменённый в проде пароль.
**Done:** `alembic downgrade` проходит; повторный `upgrade head` не меняет пароли.

#### H3-7. Загрузка картинок — лимит тела до чтения в память

- [ ] Проверять размер до полного чтения (Starlette request size limit / стрим), а не после.

**Проблема:** `admin_content_shell.py`/`admin_content_products.py` читают всё тело, потом проверяют 5MB; fallback на `Content-Type` подделываем.
**Предохранитель:** только админский маршрут (не публичный) → риск ограничен; менять аккуратно, чтобы не сломать существующую валидацию magic-bytes (`product_image_storage.py`).
**Done:** превышение размера отклоняется до аллокации всего файла.

#### H3-8. Раздельные коммиты заказ + файл 1С (POLISH)

- [ ] Документировать/усилить: при `transport=both` запись outgoing-файла делать после успешного commit заказа, с обработкой ошибки записи (не терять заказ, но логировать рассинхрон).

**Предохранитель:** не превращать файловую запись в блокирующую часть транзакции БД — иначе сбой ФС уронит оформление заказа. Достаточно: commit заказа → try запись файла → при ошибке лог + флаг для повторной постановки в очередь.
**Done:** сбой записи файла не создаёт «фантомный» заказ и не теряет реальный.

---

### H4 — Аудит по чек-листу типовых AI-проблем (безопасность, конкурентность, edge-cases)

> Прогон по стандартному списку «граблей быстрой генерации» (2026-07-22). Большинство уже закрыто другими пунктами — таблица показывает где; ниже — только НОВЫЕ действия, которых в документе ещё не было.

#### H4.1 Матрица покрытия (проверено по коду)

| Угроза | Вердикт по коду | Где закрывается |
|--------|-----------------|-----------------|
| **SQL-инъекция** | Запросы параметризованы; сырой f-string только `set_rls_user` (UUID) и динамические списки колонок (из кода, не из ввода) | **H3-1** |
| **XSS** | React экранирует; единственный `dangerouslySetInnerHTML` — legal HTML из docs (не пользовательский ввод) + санитайзер | **H4.4** (верификация), roadmap **P.26** |
| **RCE** | `eval/exec/subprocess/os.system/pickle/yaml.load/__import__/shell=True` — **0 совпадений**, поверхности нет | Действий не требуется (см. H4.5 — регресс-сторож) |
| **Открытые CORS** | Origin-список **явный** (не `*`); широки только methods/headers | **H3-3** |
| **Сломанная авторизация** | RLS + `require_admin_role` + client-scope | roadmap **P.13/P.14/P.30**, тесты `test_client_scope.py` |
| **Race conditions** | oversell (read-then-write), дубли заказов, гонка refresh | **H0-1, H0-2, H3-4** |
| **Утечки памяти** | `rate_limit._hits` растёт без вытеснения | **H4.2** (новое) |
| **N+1** | Каталог/заказы/транзит | **P2-10…P2-13**, бэкенд-аудит |
| **Конфликты схем (`userId`/`user_id`)** | Contract-first OpenAPI + сгенерированные типы ловят расхождение на компиляции | **H4.3** (проверочный пункт) |
| **Edge-cases ввода** | `email` = `str` (без формата), `comment` без `max_length` | **H4.4** (новое) |
| **Проглатывание `except`** | `check_database`, purge кэша | **H0-4** + логирование |
| **Дубли логики** | роут фильтров `/catalog/filters` и `/meta/catalog/filters` | **H4.6** (polish) |
| **Тесты «симулируют ответ»** | нет тестов на конкуренцию заказов | **H0-1/H0-2** (реальные тесты) |

#### H4.2. IMPORTANT: утечка памяти в in-process rate limiter

- [ ] Устранить неограниченный рост `FixedWindowRateLimiter._hits` (ключи по IP/логину никогда не удаляются).

**Проблема:** `app/core/rate_limit.py` — `self._hits: dict` копит запись на каждый уникальный ключ (IP) навсегда. За недели аптайма при переборе IP — медленная утечка и деградация.
**Как делать:**
- Идеально — закрывается переходом на **Redis-лимитер** (H3-2 / roadmap 12.9): у ключей будет TTL, память не растёт. **Приоритетное решение.**
- До перехода — временный предохранитель: периодически чистить протухшие окна (при `check()` удалять записи старше `window_sec`, либо ограничить размер словаря LRU).

**Предохранитель:** чистку делать под тем же `threading.Lock`, не менять семантику лимита (10/60с для логина). После перехода на Redis — удалить in-process структуру, не держать обе.
**Done:** память лимитера не растёт при длительном аптайме (или лимитер вынесен в Redis с TTL).

#### H4.3. POLISH: защита от дрейфа схем API (`userId` vs `user_id`)

- [ ] Добавить в CI проверку «сгенерированный клиент актуален»: `npm run generate:api` не даёт diff (иначе фронт разошёлся с OpenAPI).

**Проблема:** сейчас защита есть (contract-first + типы), но только если `generate:api` реально прогнан. Забыли перегенерировать — типы устарели, а тесты с захардкоженными полями это не поймают.
**Предохранитель:** проверка в CI, не в рантайме. Не менять формат контракта.
**Done:** CI падает, если сгенерированный клиент отличается от OpenAPI.

#### H4.4. IMPORTANT: edge-cases ввода + верификация санитайза

- [x] `email` в схемах — `EmailStr` + `email-validator` в `requirements.txt` (`schemas/auth.py`, `schemas/admin.py`, `schemas/platform_admin.py`).
- [x] `comment` заказа — `max_length=2000` (`schemas/orders.py`).
- [x] **XSS-санитайз верифицирован:** `sanitize-legal-html` вызывается в `load-document.ts` до рендера (SSR, сервер).
- [ ] Покрыть тестом «`<script>` не рендерится».

**Проблема:** «нет email / имя из 500 символов / дата 1900» — классические edge-cases. Часть строк уже лимитирована (`full_name` 200, `delivery_address` 500), но `email` без формата и `comment` без лимита остаются.
**Предохранитель:**
- `EmailStr` тянет зависимость `email-validator` — добавить в `requirements.txt`; проверить, что существующие «пустые/None» email не начнут падать (поле опционально — оставить `str | None`).
- `max_length` на `comment` не должен обрезать легитимные комментарии — 2000 с запасом.
- Изменения схем → `npm run generate:api` (контракт).
**Done:** невалидный email отклоняется с понятной ошибкой; сверхдлинный `comment` отклоняется; тест подтверждает, что `<script>` в legal-HTML не исполняется.

#### H4.5. POLISH: регресс-сторож против появления RCE/опасных вызовов

- [x] Добавить `S`-правила ruff (bandit): `pyproject.toml` — `select = [..., "S"]` с обоснованными исключениями; `S110` (except-pass) исправлен в cache-purge; `S324` (MD5 для UUID) аннотирован; `S608` в ignore (SQLAlchemy bind-params).

**Проблема:** сейчас поверхности RCE нет — важно не дать ей появиться при будущей генерации.
**Предохранитель:** включать `S`-правила ruff точечно (могут дать шум на тестах) — разрешить исключения в тестовой папке.
**Done:** CI падает при появлении опасного вызова в проде-коде.

#### H4.6. POLISH: дубли логики

- [x] Свести дублирующие роуты фасетов: `/catalog/filters` и `/catalog/facets` скрыты из схемы (`include_in_schema=False`, `deprecated=True`); каноничный маршрут — `/meta/catalog/filters`.

**Предохранитель:** перед удалением — проверить, что фронт не зовёт оба (`rg` по `meta/catalog/filters`). Сохранить обратную совместимость, если внешний потребитель использует старый путь.
**Done:** одна реализация фасетов; дубль удалён или обоснован в коде.

---

### H — порядок и предохранители (общее)

1. **Каждый пункт — отдельный минимальный PR** с тестами; после каждого прогонять quality gates (§8) и `dev-restart`.
2. **BLOCKER-порядок:** H0-1 → H0-2 → H0-4 → H0-3 (деньги — самый широкий diff, делать последним из блокеров, по модулям).
3. **Не расширять scope:** money (H0-3) — только внутренняя математика, тип в OpenAPI не менять без отдельного согласования.
4. **Сверка с roadmap:** H1-4=P2-13, H3-2=12.9, H3-3=P.27, H3-4⊂P.28 — обновлять статус в PROGRESS, не плодить дубли.
5. **Тесты на конкуренцию** (H0-1, H0-2) — обязательны, иначе исправление недоказуемо.

**Привязка severity → неделя:** H0 — приоритет над P1/P2 (до открытого прода); H1/H2 — параллельно неделе 2; H3/H4 — техдолг + security-волна roadmap (неделя 3+). H4.2 (утечка памяти) и H4.4 (email/comment) — IMPORTANT, не откладывать далеко; H4.4-верификация санитайза идёт вместе с P.26.

---

## 9. История

| Дата | Изменение |
|------|-----------|
| 2026-07-22 | Первая версия по аудиту backend/frontend/infra + сверке с ADR-010 и doc 20 |
| 2026-07-22 | Добавлен Блок H (production-hardening): корректность заказов/денег, SEO/a11y/UX, чистка нейрослопа, грабли бэкенда; сверено с roadmap |
| 2026-07-22 | H1-6 (джанк: рефетч-на-фокус, ре-рендеры, вес мёртвого кода, дубли запросов); статистика на главной зафиксирована как временное решение владельца (не удалять) |
| 2026-07-22 | H4 — аудит по чек-листу типовых AI-проблем: матрица покрытия + новые пункты (утечка памяти rate_limit, EmailStr/comment, верификация санитайза, регресс-сторож RCE, дрейф схем, дубли роутов). RCE-поверхность не обнаружена |
| 2026-07-22 | H2-H4 реализованы: H3-1 (set_rls_user), H3-3 (CORS), H3-5 (UTC), H3-6 (017 downgrade, 018 идемпотентность), H4-4 (EmailStr, max_length, XSS верификация), H4-5 (ruff bandit S-правила), H4-6 (дубли роутов) |
