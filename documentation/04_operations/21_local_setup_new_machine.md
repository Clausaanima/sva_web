# 21. Установка SVA Web на новом компьютере (локальная разработка)

## SourceOfTruth

- `AGENTS.md`
- `project/database/LOCAL_DATABASES.md`
- `site/backend/.env.example`, `site/frontend/.env.example`

## Назначение

Пошаговая инструкция: развернуть сайт на **другом ноутбуке** (Windows) с переносом данных из бэкапа или с нуля.

---

## 1. Что перенести со старого ПК

| Артефакт | Где | Обязательно |
|----------|-----|-------------|
| Код | Git-репозиторий `webSva` (clone или архив) | Да |
| Бэкап БД | `project/database/backups/sva_*.dump` | Да (если нужны данные) |
| Медиа каталога/сезонности | `sva_*-media.zip` из той же папки | Если загружали фото товаров или картинки постов |
| Секреты | `site/backend/.env`, `site/frontend/.env.local` | Да (вручную, **не** в git) |

> Файлы `.env` не коммитятся. Скопируйте их отдельно (USB, защищённый архив, менеджер паролей).

---

## 2. Программное обеспечение

Установите (версии как в CI — `.github/workflows/ci.yml`):

| Компонент | Версия | Зачем |
|-----------|--------|--------|
| **Git** | актуальная | репозиторий |
| **Node.js** | **22.x** (≥ 22.6) | frontend Next.js |
| **Python** | **3.12** | backend FastAPI |
| **PostgreSQL** | **16+** | база `sva` |
| **pgAdmin** | по желанию | GUI для БД |

### PostgreSQL на Windows

1. Установите [PostgreSQL 16](https://www.postgresql.org/download/windows/) (порт по умолчанию `5432` — достаточно одного экземпляра).
2. Запомните пароль суперпользователя `postgres`.
3. Создайте БД (если восстанавливаете из дампа — скрипт restore создаст сам):

```powershell
$env:PGPASSWORD = "ВАШ_ПАРОЛЬ"
& "C:\Program Files\PostgreSQL\16\bin\createdb.exe" -h 127.0.0.1 -p 5432 -U postgres sva
```

Если на ПК два экземпляра Postgres (как на старой машине: 16 на `5433`), используйте тот порт, что в `DATABASE_URL`.

---

## 3. Клонирование и зависимости

```powershell
cd C:\dev
git clone <URL-репозитория> webSva
cd webSva
```

### Backend

```powershell
cd site\backend
py -3.12 -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt -r requirements-dev.txt
copy .env.example .env
# Отредактируйте .env: DATABASE_URL, JWT_SECRET_KEY (мин. 32 символа)
```

Пример `DATABASE_URL` (один экземпляр PG на порту 5432):

```env
DATABASE_URL=postgresql+psycopg://postgres:ВАШ_ПАРОЛЬ@127.0.0.1:5432/sva
JWT_SECRET_KEY=change-me-dev-only-min-32-chars-long!!
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

### Frontend

```powershell
cd ..\frontend
npm install
copy .env.example .env.local
```

Минимум в `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

---

## 4. База данных

### Вариант A — восстановление из бэкапа (рекомендуется)

На **старом** ПК (или перед переносом):

```powershell
cd C:\webSva
.\project\database\scripts\backup-sva-db.ps1 -IncludeSql
```

Скопируйте на новый ПК папку `project\database\backups\` (файлы `sva_*.dump`, при необходимости `*-media.zip`).

На **новом** ПК после настройки `.env`:

```powershell
cd C:\webSva
.\project\database\scripts\restore-sva-db.ps1 `
  -DumpFile project\database\backups\sva_YYYYMMDD_HHMMSS.dump `
  -MediaArchive project\database\backups\sva_YYYYMMDD_HHMMSS-media.zip `
  -DropExisting
```

Проверка:

```powershell
cd site\backend
.\.venv\Scripts\activate
python -m alembic current
```

Если версия миграций отстаёт от кода — `python -m alembic upgrade head`.

### Вариант B — пустая БД с миграциями и сидами

```powershell
cd site\backend
.\.venv\Scripts\activate
python -m alembic upgrade head
python scripts\seed_ci_minimal.py
# Опционально полный dev-каталог из XLSX:
# python scripts\run_seed.py
```

---

## 5. Запуск сайта

Из **корня** репозитория:

```powershell
npm run dev:restart
```

| Сервис | URL |
|--------|-----|
| Сайт | http://127.0.0.1:3000 |
| API / Swagger | http://127.0.0.1:8000/docs |
| Health (каталог) | http://127.0.0.1:8000/api/v1/meta/catalog/filters?scope=in_stock |

### Если что-то не работает

| Симптом | Решение |
|---------|---------|
| `ECONNREFUSED` на checkout/API | Backend не запущен — `npm run dev:restart`, проверьте порт 8000 |
| API «висит» | PostgreSQL не запущен — `services.msc` → `postgresql-x64-16` → Start |
| Пустой каталог после restore | Нет медиа — распакуйте `*-media.zip` или перезалейте фото в админке |
| Ошибка Node | Нужен Node **22+** — `node -v` |

Только frontend (без перезапуска API): `npm run dev` из корня.

---

## 6. Проверка после установки

1. Главная http://127.0.0.1:3000 — баннеры, категории, FAQ.
2. Каталог `/catalog` — товары и фильтры.
3. Вход B2B (если есть пользователь в БД).
4. Админка `/admin` (роль admin в БД).
5. Сезонность `/seasonality` (если были посты в бэкапе).

Юнит-тесты (опционально):

```powershell
cd site\backend
set SVA_SKIP_INTEGRATION=1
pytest app/tests -q

cd ..\frontend
npm run lint
npm run test
```

---

## 7. Docker (альтернатива, staging)

Для all-in-one окружения с Postgres в контейнере см. `docker-compose.staging.yml` и `documentation/04_operations/staging_compose_runbook.md`. Для ежедневной разработки на ноутбуке обычно достаточно нативного Postgres + `dev:restart`.

---

## 8. Безопасность

- Не коммитьте `.env` / `.env.local`.
- Бэкапы содержат персональные и бизнес-данные — храните офлайн или в зашифрованном хранилище.
- `JWT_SECRET_KEY` на новом ПК можно сменить; после смены все сессии разлогинятся.

## SyncWithMaster

Операционный runbook для локальной разработки; не заменяет production runbook (`20_production_infrastructure_decision.md`).
