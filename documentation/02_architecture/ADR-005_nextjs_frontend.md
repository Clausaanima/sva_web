# ADR-005: Frontend — Next.js вместо Flutter Web

## Status

**Accepted** (2026-05-15)

## Context

- B2B web-портал SVA: каталог, корзина, заказы, личный кабинет; мобильное нативное приложение **не** в scope текущей фазы.
- В репозитории есть HTML-прототипы и style guide (`documentation/07_style_guide/`), EPF и FastAPI-контракты уже зафиксированы.
- Исходный выбор **Flutter Web** увеличивает time-to-market: отдельный стек (Dart), слабая переиспользуемость прототипов, меньший пул разработчиков в РФ.
- Ограничения РФ: избегать критической зависимости от зарубежных SaaS в runtime; self-host шрифтов и статики; CI/CD предпочтительно GitLab или self-hosted.

## Decision

1. **Web UI:** `Next.js 15` (App Router) + `TypeScript` + `Tailwind CSS`.
2. **UI kit:** shadcn/ui (или эквивалент на Radix) — токены из `documentation/07_style_guide/style-guide.md`.
3. **Состояние:** TanStack Query (server state) + Zustand (корзина, UI-сессия).
4. **API-клиент:** генерация из `documentation/05_appendix/openapi_sva_v1.yaml` (Orval или `openapi-typescript` + fetch wrapper).
5. **Код:** `site/frontend/` — единственный канонический frontend-репозиторий в монорепо.
6. **Flutter Web:** deprecated; архив в `project/archive/docs-flutter/`.

## Consequences

### Positive

- Быстрее перенос макетов из HTML/CSS в production UI.
- Один язык с типизацией на границе OpenAPI ↔ UI.
- SSR/SSG для B2B-страниц, предсказуемый SEO и LCP.
- Проще найм и code review в РФ.

### Negative / trade-offs

- Отдельное нативное приложение (если понадобится) — не из того же codebase (PWA / React Native / поздний Flutter mobile).
- Offline read-only каталог (из старого Flutter-плана) **отложен** до post-MVP; MVP — online-first.

### Unchanged

- Backend: **FastAPI**, БД: **PostgreSQL**, интеграция: **1С EPF** — без изменений (ADR-001 … ADR-004).

## RF / compliance notes

| Area | Guidance |
|------|----------|
| Шрифты | Self-host (Geist/Circe), не `fonts.googleapis.com` в prod |
| CI/CD | GitLab CI или self-hosted runner (не единственная зависимость от GitHub Actions) |
| Мониторинг | Self-hosted GlitchTip/Sentry + Grafana в контуре РФ |
| Хостинг | Selectel / Yandex Cloud / VK Cloud |
| ПДн | Без передачи клиентских данных в зарубежные analytics по умолчанию |

## Implementation checklist

- [x] ADR-005 и обновление C4
- [x] `documentation/03_integration/08_frontend_nextjs_architecture.md`
- [x] Заготовка `site/frontend/` (Next.js App Router)
- [ ] Подключить Orval/openapi-typescript к `openapi_sva_v1.yaml`
- [ ] Заменить placeholder-страницы на catalog/cart/orders по `06_page_descriptions/`

## References

- Supersedes: Flutter Web (архив: `project/archive/docs-flutter/`)
- `documentation/02_architecture/04_system_architecture_c4.md`
- `documentation/03_integration/08_frontend_nextjs_architecture.md`
- `site/frontend/README.md`
