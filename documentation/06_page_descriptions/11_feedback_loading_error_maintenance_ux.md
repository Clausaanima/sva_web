# Состояния загрузки, ошибок и техработ — UX

**Дата фиксации:** 2026-05-22  
**Статус:** реализовано в `site/frontend`

---

## 1. Цель

Единые «живые» состояния вместо пустого экрана: загрузка, ошибка, пусто, техработы. Одинаково читаемо на **desktop** и **phone**.

---

## 2. Компоненты

| Компонент | Путь | Когда |
|-----------|------|-------|
| `LoadingState` | `components/feedback/loading-state.tsx` | запрос данных, route `loading.tsx` |
| `ErrorState` | `components/feedback/error-state.tsx` | сбой API, `error.tsx` |
| `EmptyState` | `components/feedback/empty-state.tsx` | пустая корзина, нет заказов |
| `MaintenanceState` | `components/feedback/maintenance-state.tsx` | `/maintenance` |
| `StateIllustration` | `components/feedback/state-illustration.tsx` | auth-required, register, forgot |
| `InlineBusy` | `components/feedback/inline-busy.tsx` | кнопки submit |

Стили: `src/app/async-states.css` (подключён в `globals.css`). Подсказки при долгой загрузке: `lib/feedback/loading-tips.ts`.

---

## 3. Route-level (Next.js App Router)

| Файл | Область |
|------|---------|
| `app/loading.tsx` | корень |
| `app/error.tsx`, `global-error.tsx` | ошибки |
| `app/not-found.tsx` | 404 |
| `(shop)/loading.tsx`, `(account)/loading.tsx` | сегменты с bottom-nav |
| `(shop)/error.tsx`, `(account)/error.tsx` | ошибки в кабинете/магазине |

### Mobile

- Иллюстрация и заголовок **не выше 40vh** — остаётся место для bottom-nav.
- Кнопка «Повторить» — `min-h-10`, full-width на узком экране.
- `compact` — меньше отступы (login, forgot-password, вложенные блоки).

---

## 4. Режим техработ

| Env | Назначение |
|-----|------------|
| `NEXT_PUBLIC_MAINTENANCE_MODE=true` | middleware редиректит shop/account → `/maintenance` |
| `NEXT_PUBLIC_MAINTENANCE_MESSAGE` | текст на странице |
| `NEXT_PUBLIC_MAINTENANCE_ETA` | опционально «когда откроем» |

**Исключения (доступны при maintenance):** `/login`, `/register`, `/forgot-password`, `/auth-required`, `/faq`, `/maintenance`.

Код: `lib/feedback/maintenance.ts`, `middleware.ts`, `app/maintenance/page.tsx`.

### Mobile

- Сообщение по центру, `px-4`, без горизонтального скролла.
- Нет bottom-nav на `/maintenance` (вне `AppShell` shop) — одна колонка текста + ETA.

---

## 5. Чеклист приёмки

- [ ] Каталог: skeleton в сетке 2 колонки на phone
- [ ] Forgot-password / auth-required: compact loading не прыгает по высоте
- [ ] Error с «Повторить» работает после offline → online
- [ ] Maintenance: с включённым env каталог редиректит; login открывается
- [ ] `prefers-reduced-motion`: анимации состояний отключены (см. `async-states.css`)
