# Epic E01 — B2B-доступ: код первого входа + админ-панель

**Дата:** 2026-06-04  
**Статус:** запланирован (единый эпик)  
**Приоритет:** P0 для production B2B (без него менеджеры не могут безопасно выдавать доступ)

## SourceOfTruth (UX и операции)

| Документ | Роль в эпике |
|----------|----------------|
| `documentation/06_page_descriptions/12_invite_first_login_ux.md` | Клиент: `/login`, `/welcome`, код `SVFA-…` |
| `documentation/06_page_descriptions/13_admin_panel_b2b_access_ux.md` | Staff: `/admin`, шаблоны, audit |
| `documentation/04_operations/17_invite_link_runbook_v1.md` | Runbook (после E07 — основной путь через админку) |
| `documentation/04_operations/18_admin_panel_manager_guide_v1.md` | Обучение менеджеров |

**Backlog ID:** `B11` в `30_day_execution_backlog.md`

---

## 1. Зачем один эпик

Раньше планировалось раздельно: **F1–F2** (клиент + API кодов) и **A1–A5** (админка). Это один продуктовый контур:

```text
Менеджер (admin) ──код──► Клиент (welcome) ──пароль──► Login ──► Каталог
```

Общие сущности: `user_invites`, `password_set_at`, `is_staff`, `admin_audit_log`, один сервис генерации кодов. Делить на два релиза невыгодно: без админки код снова уходит в SQL/CLI; без welcome код некуда вводить.

**Post-MVP вне эпика:** автоматическая отправка email, webhook при одобрении (бывший F4).

---

## 2. Definition of Done (эпик целиком)

1. Staff входит в `/admin`, создаёт пользователя, привязывает контрагента, одобряет, выпускает код.
2. Копирует готовое сообщение клиенту (шаблон «Первый вход»).
3. Клиент: `/login` → «Первый вход» → код → пароль → каталог.
4. До активации login по паролю невозможен; просроченный код — понятная ошибка.
5. «Сброс пароля» в админке → новый код + шаблон «Сброс пароля» + отзыв сессий.
6. CLI `generate_access_code.py` остаётся запасным для IT.
7. E2E: happy path welcome; smoke admin issue code (API-level или UI).
8. Runbook 17 + guide 18 актуальны; OpenAPI: `access-code/*`, `admin/*`.
9. 👤 Product Owner: один прогон с реальным менеджером на staging.

**Оценка:** ~12–15 рабочих дней (1 full-stack + ревью backend/QA).

---

## 3. Фазы реализации (порядок обязателен)

| Фаза | Было | Scope | Owner | Оценка | Критерий готовности |
|------|------|-------|-------|--------|---------------------|
| **E1** | F1 часть | Alembic: `user_invites`, `users.password_set_at`, `users.is_staff`, `admin_audit_log`, `admin_message_templates` (seed defaults) | Backend | 1–2 д | Миграции на dev/staging |
| **E2** | F1 часть | Сервис кодов (hash, TTL 7d, revoke), `POST access-code/preview`, `POST access-code/activate`, CLI | Backend | 2–3 д | CLI выдаёт рабочий код; unit-тесты |
| **E3** | F1 часть | Login: блок если `password_set_at` NULL; refresh revoke helper | Backend | 1 д | Неактивированный user не логинится паролем |
| **E4** | F2 | `/welcome` (2 шага), кнопка «Первый вход» на `/login`, `?code=` prefill | Frontend | 2–3 д | E2E welcome → catalog |
| **E5** | A1+A3 | `require_staff`, `/api/v1/admin/*` (users CRUD, clients link, access-code, audit read) | Backend | 2–3 д | Postman/pytest admin flows |
| **E6** | A2 | UI: `/admin` layout, list, card, create wizard, client search | Frontend | 3–4 д | Менеджер создаёт user без SQL |
| **E7** | A4 | Шаблоны сообщений, preview API, copy buttons, `/admin/help` | Full-stack | 2–3 д | 4 шаблона с подстановкой переменных |
| **E8** | A5 | Сброс пароля, reissue, фильтры списка, polish + docs OpenAPI | Full-stack | 2 д | Сброс → новый код → welcome |

```mermaid
flowchart LR
  E1 --> E2 --> E3 --> E4
  E2 --> E5 --> E6 --> E7 --> E8
  E4 -.->|параллельно после E3| E5
```

**Параллелизация:** после **E3** можно вести **E4** (клиент) и **E5** (admin API) параллельно; **E6** ждёт **E5**.

---

## 4. Зависимости и риски

| Риск | Митигация |
|------|-----------|
| Нет контрагента в БД | Документировать: сначала sync 1С, потом привязка в E6 |
| Staff-учётки | Seed `is_staff` для 2–3 пользователей в E1 |
| Утечка кода в логах | Audit без plaintext кода; только prefix |
| Регрессия login | E2E + тест «demo user» с `password_set_at` |

---

## 5. Трассировка на development-plan

| Шаг PROGRESS | Эпик-фазы |
|--------------|-----------|
| 3.2 Auth (расширение) | E2, E3 |
| 3.9 *(новый)* B2B access API | E1–E3, E5 |
| 5.1 Login (расширение) | E4 |
| 5.14 *(новый)* Admin + welcome UI | E4, E6–E8 |

Не закрывать 5.1 как «полный auth» до завершения **E01**.

---

## 6. Тест-план (минимум)

| ID | Сценарий |
|----|----------|
| T-E01-01 | Preview валидного кода → masked login |
| T-E01-02 | Activate → JWT + `password_set_at` set |
| T-E01-03 | Просроченный / неверный код → 400, без enumeration |
| T-E01-04 | Повтор activate того же кода → ошибка |
| T-E01-05 | Staff без `is_staff` → 403 на admin |
| T-E01-06 | Admin issue code → клиент welcome E2E |
| T-E01-07 | Password reset → старый пароль не работает |

---

## 7. Вне scope E01 (явно)

- Авто-email/SMS клиенту
- Создание контрагента в админке (только привязка из 1С)
- Саморегистрация с автокодом после Яндекс.Формы
- 2FA / WebAuthn

---

## SyncWithMaster

При изменении фаз обновить: `12_invite_first_login_ux.md` §10, `13_admin_panel_b2b_access_ux.md` §13, `30_day_execution_backlog.md` B11, `development-plan/PROGRESS.md` (3.9, 5.14).
