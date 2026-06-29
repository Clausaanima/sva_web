# FAQ / Помощь — UX

**Маршруты:** `/faq` (общедоступно), `/profile?tab=faq` (в кабинете)

**API:** `GET /api/v1/faq` — категории и вопросы из таблицы `faq` (PostgreSQL).

## Навигация

- Верхняя панель (desktop): пункт **«Помощь»**
- Нижняя панель (mobile): тот же пункт
- Профиль: вкладка **FAQ**

## Структура страницы

| Блок | Поведение |
|------|-----------|
| Поиск | Фильтрация по вопросу и ответу, подсветка совпадений |
| Категории | Слева (desktop) / чипы (mobile): доступ, каталог, заказы, оплата, поддержка |
| Аккордеон | Раскрытие ответа без перезагрузки страницы |
| «Не нашли ответ?» | Контакты менеджера (если вход выполнен) или CTA «Войти» |

## Контент

Сиды: `site/backend/scripts/seed_dev_data.py` (`FAQ_ROWS`). Редактирование в MVP — через БД / админ-процесс; на web нет CMS-редактора.

## Backend

| Артефакт | Путь |
|----------|------|
| Миграция | `alembic/versions/20260520_0007_faq.py`, `sql/007_faq.up.sql` |
| Таблица | `faq` (`category`, `question`, `answer`, `sort_order`, `is_active`) |
| Права | `GRANT SELECT ON faq TO sva_app, sva_api` |
| Эндпоинт | `GET /api/v1/faq` — публичный, `get_admin_db` |
| Доступ | Guest и Auth; без cookie |

Категории и заголовки: `FaqRepository.category_title()` / `category_sort_key()`.

## Frontend

| Файл | Роль |
|------|------|
| `components/features/faq/faq-view.tsx` | Страница и embedded-режим (`embedded`) |
| `lib/faq/api.ts` | TanStack Query → `/api/v1/faq` |
| `lib/faq/highlight.tsx` | Подсветка поиска |
| `lib/auth/use-client-session.ts` | Сессия после mount (без hydration mismatch в блоке менеджера) |

## Desktop / Mobile

- **Desktop:** категории слева, контент справа; поиск в шапке блока.
- **Mobile:** категории chips/аккордеон; поиск на всю ширину; bottom-nav «Помощь» доступен гостю; блок «Не нашли ответ?» — менеджер только после входа (гость → CTA login/register).

## Чеклист приёмки

- [ ] `/faq` открывается без авторизации
- [ ] Вопросы подтягиваются из API, не захардкожены
- [ ] Поиск находит текст в ответах
- [ ] Пункт «Помощь» в верхней навигации
- [ ] Вкладка FAQ в профиле
- [ ] Нет ошибки hydration на `/profile?tab=faq` (блок менеджера)
- [ ] **Phone:** аккордеон и поиск без horizontal scroll; safe-area над bottom-nav
