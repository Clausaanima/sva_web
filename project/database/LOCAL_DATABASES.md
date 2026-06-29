# Базы данных на этом компьютере (обнаружено 2026-05-15)

## Сводка

| СУБД | Порт | Статус | Подключение без пароля |
|------|------|--------|------------------------|
| **PostgreSQL 17** | `5432` | Запущен | Нет (`scram-sha-256`) |
| **PostgreSQL 16** | `5433` | Запущен | Нет (`scram-sha-256`) |
| **SQL Server 2022** | `1433` (default) | Запущен | Да (Windows, текущий пользователь) |

Для SVA Web нужен **PostgreSQL 16+** — рекомендуется экземпляр на порту **5433** (PG 16) или **5432** (PG 17).

---

## PostgreSQL 17

| Параметр | Значение |
|----------|----------|
| Хост | `127.0.0.1` или `localhost` |
| Порт | **5432** |
| Пользователь (по умолчанию) | `postgres` |
| CLI | `C:\Program Files\PostgreSQL\17\bin\psql.exe` |
| Данные | `C:\Program Files\PostgreSQL\17\data` |

```powershell
$env:PGPASSWORD = "ВАШ_ПАРОЛЬ"
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -h 127.0.0.1 -p 5432 -U postgres -d postgres -c "\l"
```

**GUI:** pgAdmin 4 (у вас уже настроен сервер — см. лог `AppData\Roaming\pgadmin`).

---

## PostgreSQL 16

| Параметр | Значение |
|----------|----------|
| Порт | **5433** (не 5432!) |
| CLI | `C:\Program Files\PostgreSQL\16\bin\psql.exe` |
| Данные | `C:\Program Files\PostgreSQL\16\data` |

```powershell
$env:PGPASSWORD = "ВАШ_ПАРОЛЬ"
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -h 127.0.0.1 -p 5433 -U postgres -d postgres -c "\l"
```

---

## SQL Server 2022 (Developer)

| Параметр | Значение |
|----------|----------|
| Экземпляр | `localhost` или `(local)` |
| Аутентификация | Windows (Integrated) |
| CLI | `sqlcmd` |

**Базы пользователя:**

| База | Состояние |
|------|-----------|
| `Clinic_Kuris` | ONLINE |

```powershell
sqlcmd -S localhost -E -Q "SELECT name FROM sys.databases ORDER BY name"
```

> SQL Server **не используется** в проекте SVA Web (канон — PostgreSQL).

---

## Проект SVA: строка подключения

Файл: `site/backend/.env` (создайте из `.env.example`, не коммитьте).

```env
# PostgreSQL 16 (порт 5433) — рабочий экземпляр для SVA:
DATABASE_URL=postgresql+psycopg://postgres:SvaPostgres_2026!@127.0.0.1:5433/sva

# PostgreSQL 17 (порт 5432): роль postgres отсутствует — не использовать для pgAdmin без донастройки
```

Создание БД `sva`:

```powershell
$env:PGPASSWORD = "ВАШ_ПАРОЛЬ"
& "C:\Program Files\PostgreSQL\16\bin\createdb.exe" -h 127.0.0.1 -p 5433 -U postgres sva
```

Миграции:

```powershell
cd c:\webSva\site\backend
.\.venv\Scripts\activate
$env:DATABASE_URL = "postgresql+psycopg://postgres:ВАШ_ПАРОЛЬ@127.0.0.1:5433/sva"
python -m alembic upgrade head
```

---

## Скрипт проверки

`project/database/scripts/test-connections.ps1` — после задания `$env:PGPASSWORD` проверяет Postgres и SQL Server.
