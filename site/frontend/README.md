# SVA Web Frontend (Next.js)

Стек зафиксирован в [`documentation/02_architecture/ADR-005_nextjs_frontend.md`](../../documentation/02_architecture/ADR-005_nextjs_frontend.md).

## Требования

- **Node.js ≥ 22.6** (см. предупреждение `autoskills` / `create-next-app`)
- npm 10+

## Команды

```bash
cd site/frontend
npm install
npm run dev    # http://127.0.0.1:3000 (первый запуск ~10 с до Ready)
npm run build
npm run lint
```

**Из корня репозитория (PowerShell):**

```powershell
.\dev-frontend.ps1
```

### Если `npm run dev` не стартует

| Причина | Что сделать |
|---------|-------------|
| Запуск из `C:\webSva` без `site\frontend` | `cd site\frontend` или `.\dev-frontend.ps1` |
| Node &lt; 22.6 (у вас в PATH может быть 20.17) | Установите [Node 22 LTS](https://nodejs.org), перезапустите терминал, проверьте `node -v` |
| Порт 3000 занят | `netstat -ano \| findstr :3000` — остановите процесс или `npm run dev -- --port 3001` |
| Нет `node_modules` | `npm install` в `site/frontend` |

Требование: **Node.js ≥ 22.6** (см. `package.json` → `engines`).

## Переменные окружения

Скопируйте `.env.example` → `.env.local`:

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | Base URL FastAPI (`http://localhost:8000`) |
| `NEXT_PUBLIC_YM_COUNTER_ID` | Номер счётчика Яндекс.Метрики (опционально; загрузка только после «Принять» в cookie-баннере) |

## Структура (целевая)

См. [`documentation/03_integration/08_frontend_nextjs_architecture.md`](../../documentation/03_integration/08_frontend_nextjs_architecture.md).

## Стек (development-plan 4.1)

| Пакет | Назначение |
|-------|------------|
| `@tanstack/react-query` | Server state (каталог, заказы) |
| `zustand` | Корзина (`src/stores/cart.ts`, persist) |
| `zod` | Валидация форм |
| `shadcn/ui` | `components.json`, `src/components/ui/` |

Тема SVA: `html.dark` + токены в `globals.css` (акцент `#8cc63f`). **Без** `next/font/google` / `fonts.googleapis.com`.

```bash
npx shadcn@latest add button   # пример добавления компонента
```

## API client (development-plan 4.2)

Источник: `documentation/05_appendix/openapi_sva_v1.yaml` (см. `openapi.codegen.json`).

```bash
npm run generate:api   # → src/lib/api/generated/schema.d.ts
```

| Модуль | Назначение |
|--------|------------|
| `src/lib/api/generated/schema.d.ts` | Типы OpenAPI (`Order.delivery_slot`, `manager_contact`, …) |
| `src/lib/api/client.ts` | `openapi-fetch` + Bearer + `X-Request-ID` |
| `src/lib/api/token.ts` | access/refresh в `localStorage` (до middleware 4.7) |
| `src/lib/api/auth-api.ts` | `login()`, `refreshSession()` |

`NEXT_PUBLIC_API_URL` — базовый URL (по умолчанию `http://localhost:8000`).

## Дизайн-токены (development-plan 4.3)

- `src/app/globals.css` + `src/app/fonts.css` — тёмная тема (`html.dark`), акцент `#8cc63f`, скроллбар §2.3.0.1
- `public/fonts/manrope/` — self-host Manrope (единственный UI-шрифт, woff2, кириллица, SIL OFL 1.1)
- `public/brand/` — SVG из `site/resources/brand/` (`scripts/copy-brand-assets.ps1`)

```bash
npm run dev   # http://localhost:3000 — проверка токенов и шрифтов
```

## Следующие шаги

1. **4.4** Структура папок `src/` по architecture doc
3. Страница каталога по `documentation/07_style_guide/catalog-page.html`
