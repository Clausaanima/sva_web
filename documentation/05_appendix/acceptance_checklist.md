# Appendix: Acceptance Checklist

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (раздел 15)

## Architecture and Data

- [ ] Master-of-truth boundaries documented and validated.
- [ ] Order status model consistent across all documents.
- [ ] Integration keys (`external_id_1c`, link references) aligned.
- [ ] RLS policy documented and verified.

## Integration

- [ ] Full sync executed successfully.
- [ ] Delta sync executed successfully.
- [ ] Order import from outgoing queue verified.
- [ ] Incoming response updates order status/history correctly.
- [ ] Error replay procedure tested.

## API and Security

- [ ] OpenAPI draft reviewed and accepted.
- [ ] Error contract and status codes consistent.
- [ ] Auth and token handling verified.
- [ ] Secrets management policy approved.

## UX/UI and Frontend

- [ ] Desktop and mobile behavior validated.
- [ ] Accessibility baseline checks passed.
- [ ] Critical buyer journeys pass UAT.

### MVP buyer journeys (2026-05-20, см. `06_page_descriptions/08_implemented_mvp_features.md`)

- [ ] Корзина: `/cart/in-stock` и `/cart/transit`, раздельный checkout, остаток второй секции после оформления
- [ ] Профиль: сводка (`/api/v1/me/stats`), редактирование данных, default контрагент в checkout
- [ ] Заказы: список, статусы RU, «Показать состав» с `items[]`
- [ ] FAQ: `/faq` без auth, вкладка в профиле, «Помощь» в nav, поиск по БД
- [ ] Нет hydration error на FAQ в профиле (`useClientSession`)
- [ ] **Guest access:** каталог/PDP без входа; transit/cart/profile → auth-required (`10_auth_and_guest_access_ux.md`)
- [ ] **Auth-flow:** login + register + forgot-password; менеджеры с API; mobile full-width CTA и `tel:`
- [ ] **Feedback/maintenance:** loading/error states; maintenance env (`11_feedback_loading_error_maintenance_ux.md`)

## Ops and DevOps

- [ ] Monitoring and alerting configured.
- [ ] Backup/restore drill completed.
- [ ] Release pipeline performs quality gates.

## Evidence Required per Checklist Item

| Area | Evidence Type |
|---|---|
| API contracts | OpenAPI diff + conflict log status |
| Sync reliability | run report with success/failure counters |
| Security | auth/rls/audit test report |
| UX/A11y | WCAG AA report for all screens |
| Ops | alert config screenshots + drill logs |

## AsIs

- Базовый acceptance checklist уже присутствует в master.

## ToBe

- Привязать каждый пункт к автоматическому evidence (report/link/artifact).

## SyncWithMaster

- Соответствует разделу 15 из `documentation/02_architecture/SVA_web_master_documentation.md`.
