# 20. Production infrastructure decision (Yandex Cloud)

## SourceOfTruth

- Решение зафиксировано: **2026-06-22**
- Связанные шаги плана: **8.1**, **12.12**, **10.1–10.2**
- Провайдер web-контура: **Yandex Cloud** (регион **Россия**, `ru-central1`)
- Контекст: один разработчик; целевая нагрузка **200–400 одновременных** пользователей в пике

## Status

**Accepted** — каноническая схема до первого production-релиза и масштабирования Phase 2.

---

## 1. Решение (кратко)

Web-контур **не монолит на одном диске**, а **три независимые части** + 1С вне облака:

| Часть | Где | Назначение |
|-------|-----|------------|
| **App-сервер** | 1× Compute Cloud (VPS) | Next.js, FastAPI, Redis, nginx |
| **База данных** | Managed Service for PostgreSQL | Транзакции, RLS, каталог, заказы |
| **Фото каталога** | Object Storage **STANDARD** + CDN | Изображения товаров |
| **1С + EPF** | Отдельный Windows-хост (не Yandex Cloud) | Учёт, sync, файловые очереди |

**Не используем:** Supabase, Kubernetes на старте, отдельный VPS под Redis, отдельный сервер под фото.

---

## 2. Схема

```mermaid
flowchart TB
    users[Пользователи] --> cdn[CDN + Object Storage STANDARD]
    users --> lb[HTTPS nginx на App VPS]
    lb --> web[Next.js]
    lb --> api[FastAPI]
    web --> api
    api --> redis[Redis в Docker]
    api --> pg[(Managed PostgreSQL)]
    cdn -.->|URL в БД| pg
    epf[1С EPF] -->|VPN HTTPS sync| api
    epf --> unf[1С УНФ]
```

**Сеть:** App VPS и Managed PostgreSQL — одна **VPC**, PostgreSQL **без публичного IP**. App VPS — **с публичным IP** (443/80). Порты **5432**, **6379** в интернет **не открывать**.

---

## 3. Спецификация по компонентам

### 3.1 App-сервер (Compute Cloud)

| Параметр | Production | Минимум (бюджетный старт) |
|----------|------------|---------------------------|
| vCPU | **8** (доля **100%**) | 4 (100%) |
| RAM | **16 GB** | 8 GB |
| Диск | **1× network-ssd, 50–60 GB** | network-ssd 40 GB |
| Публичный IP | **Да** | Да |
| Прерываемая ВМ | **Нет** | Нет |
| ОС | Ubuntu 22.04 LTS | — |

**На VPS (Docker Compose):**

- `web` — Next.js standalone (`site/frontend/Dockerfile`)
- `api` — FastAPI (`site/backend/Dockerfile`); prod: gunicorn + uvicorn workers (не один процесс)
- `redis` — кэш facets / FAQ / stats; **остатки не кэшировать** (ADR-010)
- `nginx` на хосте — TLS, прокси `/` → web, `/api/v1` → api

**Исходящий трафик (оценка бюджета):** **100–200 GB/мес** (HTML + JSON API; фото — через CDN, не через VPS).

**Артефакт деплоя:** базироваться на `docker-compose.staging.yml`, prod-вариант **без** контейнера `postgres` (БД — managed).

---

### 3.2 База данных (Managed PostgreSQL 16)

| Параметр | Production | Минимум |
|----------|------------|---------|
| Класс хоста | **Стандартный**, **4 vCPU**, **8–16 GB RAM** | 2 vCPU, 8 GB (только краткий старт) |
| Диск | **network-ssd, 50–100 GB** | не менее 50 GB |
| Хостов в кластере | **1** (без HA-реплики на старте) | 1 |
| Публичный IP | **Нет** | Нет |
| Бэкапы | PITR + daily (настройки кластера) | — |

**Подключение приложения:**

- `DATABASE_URL` — admin (`postgres`) для auth lookup и миграций
- `DATABASE_API_URL` / роль **`sva_api`** — RLS (см. `site/backend/app/core/config.py`)

**RPO/RTO:** как в `documentation/02_architecture/05_database_rls_backup_migrations.md` (RPO ≤ 15 мин, RTO ≤ 4 ч).

---

### 3.3 Фото (Object Storage + CDN)

| Параметр | Значение |
|----------|----------|
| Класс хранения | **STANDARD** (активный каталог, частые чтения) |
| CDN | **Да**, с первого production-релиза |
| Бакет | отдельный, например `sva-catalog-prod` |
| URL в БД | `https://<cdn-host>/catalog/...` |

**Не использовать для боевого каталога:** COLD, ICE (дорогие чтения / архивный минимум срока).

**Бэкапы БД** (дампы) при необходимости — отдельный бакет класса **COLD**.

**Исходящий трафик CDN (оценка бюджета):** **200–500 GB/мес** на старте.

**AsIs код:** фото в `site/frontend/public/catalog/`, раздача `/media/catalog/` — **только dev/staging**; prod — миграция upload/import в Object Storage (задача перед 10.2).

---

### 3.4 Дополнительные сервисы Yandex Cloud

| Сервис | Приоритет | Зачем |
|--------|-----------|-------|
| **VPC** | Обязательно | Private network App ↔ PostgreSQL |
| **Certificate Manager** | Обязательно | HTTPS |
| **Cloud DNS** | Желательно | Домен сайта и CDN |
| **Lockbox** | После первого деплоя | JWT, пароли БД, ключи S3 |
| **Cloud Monitoring** | После первого деплоя | CPU/RAM, алерты |
| **Container Registry** | С CI/CD (фаза 9) | Образы api/web |
| **Application Load Balancer** | Phase 2 | Второй app-VPS |
| **Managed Redis** | Phase 2 | Опционально при росте |

---

### 3.5 Вне Yandex Cloud

| Компонент | Примечание |
|-----------|------------|
| **1С:УНФ + EPF** | Windows, VPN или IP-whitelist на `/sync/*` |
| **GigaChat** (fitting room) | Внешний API Сбера, ключ в Lockbox/.env |
| **Uptime-мониторинг** | UptimeRobot / Telegram на `GET /health` |

---

## 4. Staging

**До production (шаг 12.12):** тот же провайдер и **та же топология**, уменьшенные классы допустимы:

- App VPS: 4 vCPU / 8 GB
- Managed PG: 2 vCPU / 8 GB, 20–50 GB disk
- Object Storage: отдельный бакет `sva-catalog-staging` или подпапка

**Альтернатива на время разработки:** локальный `docker compose` (`docker-compose.staging.yml`) — см. `documentation/04_operations/staging_compose_runbook.md`. Перед prod — обязательная проверка на VPS с HTTPS (gate **12.12** 👤).

---

## 5. Ориентир бюджета (₽/мес, с НДС, грубо)

| Статья | Production |
|--------|------------|
| App VPS 8/16 | 6 000–10 000 |
| Managed PostgreSQL 4/8, 50–100 GB | 8 000–12 000 |
| Object Storage STANDARD + CDN | 1 000–5 000 |
| DNS, мониторинг | 0–1 000 |
| **Итого web-контур** | **~15 000–28 000** |

1С — отдельный бюджет (обычно уже есть).

---

## 6. Масштабирование (Phase 2, не сейчас)

| Сигнал | Действие |
|--------|----------|
| CPU App VPS > 80% sustained | Апгрейд тарифа или 2-й App VPS + ALB |
| PostgreSQL CPU / slow queries | 4→8 vCPU, read replica |
| Redis / деплой | Managed Redis |
| 1000+ concurrent | PgBouncer, 3+ API replicas, рассмотреть Kubernetes |

---

## 7. Чеклист реализации (план работ)

| ID | Задача | Шаг плана |
|----|--------|-----------|
| INF-01 | VPC + подсети + security groups | 8.1, 12.12 |
| INF-02 | Managed PostgreSQL (без public IP) | 8.1 |
| INF-03 | App VPS + Docker Compose prod (без postgres) | 8.1, 12.12 |
| INF-04 | Object Storage STANDARD + CDN + домен | 8.1, 10.1 |
| INF-05 | nginx + Certificate Manager + HTTPS | 12.12 |
| INF-06 | `.env` prod: DATABASE_URL, REDIS_URL, CORS, JWT | 10.1 |
| INF-07 | Импорт фото в S3; URL в `product_images` | 10.1 |
| INF-08 | VPN / whitelist 1С → `/sync/*` | 8.1, 10.2 |
| INF-09 | PITR + тест restore PostgreSQL | 10.1 |
| INF-10 | Мониторинг `/health` + алерты | 10.3 |
| INF-11 | `19_pre_deploy_checklist_sva.md` (SVA-стек) | 12.12 |
| INF-12 | gunicorn workers + Redis rate limit (multi-instance ready) | 10.1 |

---

## 8. Связанные документы

- `docker-compose.staging.yml` — шаблон compose (dev/staging)
- `documentation/04_operations/staging_compose_runbook.md`
- `documentation/04_operations/11_devops_deployment_and_observability.md`
- `documentation/02_architecture/ADR-005_nextjs_frontend.md` (RF / хостинг)
- `documentation/02_architecture/ADR-010_data_cache_policy.md` (Redis, без кэша остатков)
- `development-plan/phases/phase-08-staging-uat.md` §8.1
- `development-plan/phases/phase-12-business-logic.md` §12.12
- `development-plan/phases/phase-10-production.md`

## SyncWithMaster

При смене топологии или провайдера — обновить этот документ и шаги **8.1**, **12.12**, **10.1** в `development-plan/`.
