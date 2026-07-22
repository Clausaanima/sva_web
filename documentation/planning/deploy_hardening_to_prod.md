# Plan деплоя hardening-изменений в продакшен

**Дата составления:** 2026-07-22  
**Источник изменений:** production_performance_plan.md — блоки P0–P3 и H0–H4 (все выполнены)  
**Контекст:** Изменения накопились в рабочей ветке, ни один коммит ещё не сделан.  
**Оценка риска:** Средний. Есть миграции БД и изменения в критических сервисах (заказы, токены).

---

## Обзор изменений (что едет в прод)

### Бэкенд (site/backend/)
| Категория | Файлы | Блок |
|-----------|-------|------|
| Воркеры API (gunicorn) | `docker-entrypoint.sh`, `Dockerfile` | P0-1 |
| Пул БД + statement_timeout | `config.py`, `database.py` | P0-2 |
| Медленные запросы (лог) | `database.py`, `http_metrics.py` | P3-15 |
| /health → 503, /metrics токен | `api/health.py`, `config.py` | P3-15, H0-4 |
| Схемы заказов: Decimal | `schemas/orders.py` | H0-3 |
| Сервис заказов: lock, idempotency, Decimal | `services/orders_service.py` | H0-1, H0-2, H0-3 |
| Репозиторий заказов: advisory_lock | `repositories/orders.py` | H0-1, H0-2 |
| Refresh token race fix | `repositories/refresh_tokens.py`, `services/auth_service.py` | H3-4 |
| set_rls_user: убран f-string | `core/database.py` | H3-1 |
| CORS: явные методы/заголовки | `main.py` | H3-3 |
| datetime.now → UTC | `services/orders_1c_queue_service.py` | H3-5 |
| Файл 1С после commit | `services/orders_1c_queue_service.py`, `orders_service.py` | H3-8 |
| Лимит загрузки картинок | `api/v1/admin_content_helpers.py`, `admin_content_products.py`, `admin_content_shell.py` | H3-7 |
| EmailStr + max_length | `schemas/admin.py`, `schemas/auth.py`, `schemas/platform_admin.py`, `schemas/orders.py` | H4-4 |
| ruff S-правила (bandit) | `pyproject.toml`, несколько файлов noqa | H4-5 |
| Дублирующие роуты фасетов | `api/v1/catalog.py` | H4-6 |
| Миграция 017 downgrade | `alembic/versions/20260706_0017_invite_templates.py`, `sql/017_invite_templates.down.sql` | H3-6 |
| Миграция 018 idempotency | `alembic/versions/sql/018_staff_bootstrap.up.sql` | H3-6 |
| **Новая миграция 030** | `alembic/versions/20260722_0030_idempotency_api_grant.py` | H0-2 |
| email-validator зависимость | `requirements.txt` | H4-4 |

### Новые миграции (порядок важен)
| Ревизия | Что делает |
|---------|-----------|
| `20260722_0028_home_stock_cards` | Таблица home_stock_cards (P1-5) |
| `20260722_0029_perf_indexes` | Индексы GIN + FK (P2-10..P2-13) |
| `20260722_0030_idempotency_api_grant` | GRANT SELECT,INSERT ON idempotency_keys TO sva_api |

### Фронтенд (site/frontend/)
| Что | Файлы | Блок |
|-----|-------|------|
| Тост при добавлении в корзину | `stores/toast.ts`, `components/feedback/cart-toast.tsx`, `app-shell.tsx`, `use-product-card-cart.tsx` | H1-1 |
| robots.ts, sitemap.ts | `app/robots.ts`, `app/sitemap.ts` | H1-2 |
| OG-теги, JSON-LD, metadataBase | `app/layout.tsx`, `app/page.tsx`, каталог, admin/auth layout | H1-2 |
| `<main>` + skip-link a11y | `components/layout/app-shell.tsx` | H1-3 |
| ESC + autoFocus в диалоге | `admin-confirm-dialog.tsx` | H1-3 |
| Ошибки не показывают сырое message | `lib/auth/messages.ts` | H1-5 |
| refetchOnWindowFocus: false | `lib/query/make-query-client.ts` | H1-6 |
| Удалены мёртвые компоненты | 5 файлов удалено | H1-6, H2 |
| Статус фото: текст вместо эмодзи | `admin/content-products-list-view.tsx` | H2 |
| Очистка landing-content.ts | `lib/home/landing-content.ts` | H2 |

### Инфраструктура
| Что | Файлы | Блок |
|-----|-------|------|
| nginx sva-cache.conf | `deploy/nginx/sva-cache.conf` (новый) | P0-3 |
| healthcheck-cron.sh | `scripts/healthcheck-cron.sh` (новый) | P3-15 |
| deploy-prod.ps1 обновлён | `scripts/deploy-prod.ps1` | P3-15 |
| bootstrap-vm.sh обновлён | `deploy/bootstrap-vm.sh` | P3-15 |
| CI: проверка generate:api | `.github/workflows/ci.yml` | H4-3 |
| env.prod.example обновлён | `deploy/env.prod.example` | P3-15 |

---

## Шаг 0: Подготовка (до деплоя, локально)

### 0.1 — Зафиксировать изменения (commit)
```bash
# из корня репозитория
git add site/backend/ site/frontend/src/ scripts/ deploy/ .github/ documentation/planning/
git add -u   # удалённые файлы (мёртвые компоненты)
git commit -m "feat: production hardening P0-P3, H0-H4 — gunicorn, pool, cache, orders, security"
git push origin main
```

### 0.2 — Обязательно: локальный CI-прогон
```bash
# Backend unit-тесты (без БД)
cd site/backend
ruff check app
set SVA_SKIP_INTEGRATION=1&& pytest app/tests -q

# Frontend lint + тесты
cd site/frontend
npm run lint
npm run test
```

**Критерий:** 0 ruff errors, 0 test errors (2 pre-existing failure в `test_production_surface` — известные, не блокируют).

---

## Шаг 1: Переменные окружения на сервере

Зайти на сервер (`ssh ubuntu@prod`) и отредактировать `.env.prod`:

```bash
# Открыть редактор
nano /opt/sva/.env.prod
```

Добавить/проверить следующие переменные:

```env
# P0-1: Gunicorn воркеры (на 2 vCPU — 5, на 4 vCPU — 9)
WEB_CONCURRENCY=5

# P0-2: Пул БД
DB_POOL_SIZE=5
DB_MAX_OVERFLOW=5
DB_POOL_RECYCLE_SEC=1800
DB_STATEMENT_TIMEOUT_MS=8000
DB_ADMIN_STATEMENT_TIMEOUT_MS=20000
GUNICORN_TIMEOUT=60

# P3-15: Метрики
# Если пусто — /metrics вернёт 404 в production (безопасно)
# Для Prometheus: сгенерировать: python -c "import secrets; print(secrets.token_urlsafe(32))"
METRICS_TOKEN=<сгенерировать>

# P3-15: Логирование медленных запросов (мс)
SLOW_REQUEST_THRESHOLD_MS=500
SLOW_SQL_THRESHOLD_MS=500
```

**Проверить что уже есть** (не перезаписывать):
- `JWT_SECRET_KEY` — должен быть уже установлен, не менять
- `DATABASE_URL` / `API_DATABASE_URL` — не трогать
- `REDIS_URL` — не трогать

---

## Шаг 2: Загрузка новых файлов на сервер

```powershell
# С локальной машины (Windows), из корня репозитория
.\scripts\deploy-prod.ps1
```

Если `deploy-prod.ps1` недоступен — вручную:
```bash
# На сервере: git pull из репозитория
cd /opt/sva
git pull origin main
```

**Проверить что скопировалось:**
- `deploy/nginx/sva-cache.conf` → `/etc/nginx/conf.d/sva-cache.conf`
- `scripts/healthcheck-cron.sh` → `/usr/local/bin/sva-healthcheck`

---

## Шаг 3: nginx — применить gzip + кэш-конфиг

```bash
# На сервере
sudo nginx -t                      # проверка синтаксиса
sudo systemctl reload nginx        # применить без даунтайма
```

**Проверить:**
```bash
curl -I -H "Accept-Encoding: gzip" https://svabot.ru/api/v1/catalog/facets
# Должен содержать: Content-Encoding: gzip
```

---

## Шаг 4: Миграции БД (КРИТИЧЕСКИЙ ШАГ)

⚠️ **Порядок критичен. Делать до перезапуска контейнеров.**

```bash
# На сервере
cd /opt/sva/site/backend

# 1. Проверить текущую головную ревизию
docker compose exec api alembic current

# 2. Посмотреть что будет накатываться
docker compose exec api alembic history --indicate-current | head -20

# 3. Применить миграции
docker compose exec api alembic upgrade head
```

**Ожидаемые ревизии (если не накатывались):**
- `20260722_0028_home_stock_cards` — таблица home_stock_cards
- `20260722_0029_perf_indexes` — GIN/FK индексы (может занять 1–3 мин на большом каталоге)
- `20260722_0030_idempotency_api_grant` — GRANT для sva_api на idempotency_keys

**Если что-то пошло не так:**
```bash
# Откат последней ревизии
docker compose exec api alembic downgrade -1
```

---

## Шаг 5: Пересборка и перезапуск контейнеров

```bash
cd /opt/sva

# Пересборка образов (backend + frontend)
docker compose -f docker-compose.prod.yml build --no-cache api frontend

# Перезапуск с zero-downtime (один за одним)
docker compose -f docker-compose.prod.yml up -d --no-deps api
sleep 15   # дать время на startup
docker compose -f docker-compose.prod.yml up -d --no-deps frontend
```

**Альтернатива (с даунтаймом ~30с):**
```bash
docker compose -f docker-compose.prod.yml up -d --build
```

---

## Шаг 6: Smoke-тесты после деплоя

### 6.1 Базовый health-check
```bash
curl -sf http://127.0.0.1:8000/health | python3 -m json.tool
# Ожидаем: {"status":"ok","database":"ok","cache":"ok","version":"..."}
# HTTP 200; если 503 — база недоступна, смотреть логи
```

### 6.2 Проверка воркеров gunicorn
```bash
docker compose logs api | grep -E "Booting|Listening|worker" | tail -10
# Ожидаем: N строк "Booting worker with pid"
```

### 6.3 Метрики (если METRICS_TOKEN задан)
```bash
TOKEN=$(grep '^METRICS_TOKEN=' .env.prod | cut -d= -f2-)
curl -sf -H "Authorization: Bearer $TOKEN" http://127.0.0.1:8000/metrics | head -20
# Ожидаем: prometheus text format
```

### 6.4 Проверка nginx gzip
```bash
curl -sI -H "Accept-Encoding: gzip" https://svabot.ru/api/v1/meta/catalog/filters | grep -i content-encoding
# Ожидаем: content-encoding: gzip
```

### 6.5 CORS заголовки
```bash
curl -sI -X OPTIONS https://svabot.ru/api/v1/catalog \
  -H "Origin: https://svabot.ru" \
  -H "Access-Control-Request-Method: GET" | grep -i access-control
# Ожидаем: Allow-Origin, Allow-Methods с явным списком (не *)
```

### 6.6 robots.txt и sitemap
```bash
curl -sf https://svabot.ru/robots.txt
curl -sf https://svabot.ru/sitemap.xml | head -30
# Ожидаем: robots.txt с Disallow для /admin/ и Sitemap ссылкой
# sitemap.xml с 8 публичными страницами
```

### 6.7 Проверка формы заказа (вручную)
- Войти в кабинет → добавить товар в корзину → должен появиться тост-уведомление
- Оформить тестовый заказ → убедиться что создаётся (не падает с decimal-ошибкой)

---

## Шаг 7: Установка healthcheck cron (если не настроен)

```bash
# На сервере
sudo cp /opt/sva/scripts/healthcheck-cron.sh /usr/local/bin/sva-healthcheck
sudo chmod +x /usr/local/bin/sva-healthcheck

# Добавить в cron (если ещё нет)
crontab -l | grep -q sva-healthcheck || \
  (crontab -l 2>/dev/null; echo "* * * * * ALERT_EMAIL='' /usr/local/bin/sva-healthcheck >> /var/log/sva-health.log 2>&1") | crontab -

# Проверить что работает
/usr/local/bin/sva-healthcheck && tail -5 /var/log/sva-health.log
```

---

## Шаг 8: Мониторинг первых 30 минут

```bash
# Смотреть логи API в реальном времени
docker compose -f docker-compose.prod.yml logs -f api | grep -E "ERROR|SLOW_REQUEST|SLOW_SQL|WARNING"

# Смотреть логи в реальном времени
docker compose logs -f api 2>&1 | grep -v "200 OK"
```

**На что обратить внимание:**
- `SLOW_REQUEST` — запросы >500мс (нормально иметь единичные, плохо — массово)
- `SLOW_SQL` — медленные запросы к БД >500мс
- Любые `ERROR` или `5xx` в access-логе

---

## Откат (если что-то пошло не так)

### Откат кода (без отката БД)
```bash
cd /opt/sva
git revert HEAD    # или git reset --hard <предыдущий_коммит>
docker compose -f docker-compose.prod.yml up -d --build
```

### Откат миграций
```bash
# Откатить по одной
docker compose exec api alembic downgrade -1   # 030 → 029
docker compose exec api alembic downgrade -1   # 029 → 028
docker compose exec api alembic downgrade -1   # 028 → 027
```

⚠️ **Откат 028/029 безопасен** (DROP TABLE, DROP INDEX — данные не теряются).  
⚠️ **030 безопасен** (REVOKE — только права, без изменения данных).

---

## Чеклист деплоя

```
[ ] 0. git commit + push + CI зелёный
[ ] 0. Локальный pytest + ruff — чисто
[ ] 1. Переменные окружения добавлены/проверены в .env.prod
[ ] 2. Файлы загружены на сервер (deploy-prod.ps1 или git pull)
[ ] 3. nginx -t → reload (gzip и cache-zone применились)
[ ] 4. Миграции накатаны (alembic upgrade head, проверить 028+029+030)
[ ] 5. Docker rebuild + restart API + Frontend
[ ] 6. /health → {"status":"ok",...}
[ ] 7. Воркеры gunicorn запустились (N > 1)
[ ] 8. CORS заголовки корректны
[ ] 9. robots.txt и sitemap.xml отдаются
[10] Тост при добавлении в корзину работает
[11] Тестовый заказ создаётся без ошибок
[12] Healthcheck cron установлен
[13] Логи 30 минут — без новых ERROR
```

---

## Примечания

### Decimal в заказах (H0-3)
Схема изменила тип цен с `float` на `Decimal`. JSON-сериализация Decimal → строка/число полностью прозрачна для клиента (Pydantic). Существующие заказы в БД не затрагиваются. Если 1С-EPF парсит суммы — проверить что формат ответа не изменился (`curl` /api/v1/orders/{id} после деплоя).

### Refresh token race (H3-4)
Существующие refresh-токены в БД не затрагиваются. При первом же refresh после деплоя старый токен атомарно отзывается и выдаётся новый — это стандартное поведение, пользователь ничего не заметит.

### Email validation (H4-4)
Если в базе есть пользователи с невалидным форматом email — их email не изменится (только ввод через форму теперь валидируется). Обновление профиля с таким email потребует ввода корректного адреса.

### /catalog/filters и /catalog/facets (H4-6)
Роуты скрыты из OpenAPI schema (`include_in_schema=False`) но физически работают. Если EPF/внешний потребитель использует эти пути — будет работать. Фронт уже использует `/meta/catalog/filters`.

### CI: generate:api check (H4-3)
Новый шаг в CI потребует что `schema.d.ts` в репо совпадает с OpenAPI-контрактом. Если при пуше CI падает с «Generated API client is out of date» — нужно локально запустить `npm run generate:api` и закоммитить результат.
