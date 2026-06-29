# Прогресс разработки



Отмечайте `[x]` только когда выполнены **все** проверки шага в соответствующем файле фазы.



**Легенда:** `[ ]` не начато · `[~]` в работе · `[x]` готово · `[!]` заблокировано  

**👤** — после работы агента **вы** проверяете по [`owner-verification-gates.md`](owner-verification-gates.md); агент шлёт чеклист и ждёт ответ ([`AGENT-handoff-protocol.md`](AGENT-handoff-protocol.md)).



---



## Фаза 0 — Ориентация



| ID | 👤 | Шаг | Статус |

|----|:--:|-----|--------|

| 0.1 | | [Карта репозитория и роли документов](phases/phase-00-orientation.md#01-карта-репозитория) | [x] |

| 0.2 | ✓ | [Локальное окружение разработчика](phases/phase-00-orientation.md#02-локальное-окружение) · [инструкция 👤](owner-verification-gates.md#-02--локальное-окружение) | [x] |



## Фаза 1 — Контракты и freeze



| ID | 👤 | Шаг | Статус |

|----|:--:|-----|--------|

| 1.1 | | [Ревью OpenAPI и каталога эндпоинтов](phases/phase-01-contracts.md#11-ревью-openapi) | [x] |

| 1.2 | | [Журнал конфликтов контрактов](phases/phase-01-contracts.md#12-conflict-log) | [x] |

| 1.3 | ✓ | [Матрица статусов заказа](phases/phase-01-contracts.md#13-матрица-статусов) · [инструкция 👤](owner-verification-gates.md#-13--матрица-статусов-заказа) | [x] |

| 1.4 | | [Файловый контракт очередей 1С](phases/phase-01-contracts.md#14-файловые-очереди) | [x] |

| 1.5 | | [Release checklist и UAT-минимум](phases/phase-01-contracts.md#15-release-checklist) | [x] |

| 1.6 | ✓ | [Formal sign-off контрактов v1](phases/phase-01-contracts.md#16-sign-off) · [инструкция 👤](owner-verification-gates.md#-16--sign-off-контрактов-v1) | [x] |



## Фаза 2 — База данных



| ID | 👤 | Шаг | Статус |

|----|:--:|-----|--------|

| 2.1 | ✓ | [Сверка схемы ERD ↔ DBML ↔ SQL-черновики](phases/phase-02-database.md#21-сверка-схемы) · [инструкция 👤](owner-verification-gates.md#-21--схема-бд) | [x] |

| 2.2 | | [Миграции и порядок применения](phases/phase-02-database.md#22-миграции) | [x] |

| 2.3 | | [RLS и роли доступа](phases/phase-02-database.md#23-rls) | [x] |

| 2.4 | | [Сиды и тестовые данные](phases/phase-02-database.md#24-сиды) | [x] |



## Фаза 3 — Backend (FastAPI)



| ID | 👤 | Шаг | Статус |

|----|:--:|-----|--------|

| 3.1 | | [Каркас `site/backend/`](phases/phase-03-backend.md#31-каркас) | [x] |

| 3.2 | | [Auth: login, refresh, JWT](phases/phase-03-backend.md#32-auth) | [x] |

| 3.3 | | [Catalog API](phases/phase-03-backend.md#33-catalog) | [x] |

| 3.4 | | [Cart API](phases/phase-03-backend.md#34-cart) | [x] |

| 3.5 | | [Orders + delivery slot](phases/phase-03-backend.md#35-orders) | [x] |

| 3.6 | | [Transit / preorder](phases/phase-03-backend.md#36-transit) | [x] |

| 3.7 | | [Ошибки и envelope](phases/phase-03-backend.md#37-errors) | [x] |

| 3.8 | ✓ | [Health, версия, локальный smoke](phases/phase-03-backend.md#38-smoke) · [инструкция 👤](owner-verification-gates.md#-38--backend-smoke) | [x] |
| 3.9 | ✓ | [Epic E01 backend: коды + admin API](phases/phase-03-backend.md#39-epic-e01--b2b-access-backend) · [эпик](../documentation/planning/epic_e01_b2b_access_admin_and_first_login.md) | [~] |



## Фаза 4 — Frontend: фундамент



| ID | 👤 | Шаг | Статус |

|----|:--:|-----|--------|

| 4.1 | | [Зависимости: shadcn, TanStack Query, Zustand](phases/phase-04-frontend-foundation.md#41-зависимости) | [x] |

| 4.2 | | [OpenAPI codegen (Orval / openapi-typescript)](phases/phase-04-frontend-foundation.md#42-codegen) | [x] |

| 4.3 | ✓ | [Токены, шрифты, globals.css](phases/phase-04-frontend-foundation.md#43-дизайн-токены) · [инструкция 👤](owner-verification-gates.md#-43--визуал-токены-sva) | [ ] |

| 4.4 | | [Структура папок `src/`](phases/phase-04-frontend-foundation.md#44-структура) | [x] |

| 4.5 | ✓ | [Layout, header, bottom-nav](phases/phase-04-frontend-foundation.md#45-layout-навигация) · [инструкция 👤](owner-verification-gates.md#-45--навигация) | [ ] |

| 4.6 | | [API client + env](phases/phase-04-frontend-foundation.md#46-api-client) | [x] |

| 4.7 | | [Middleware auth (заглушка → реальная)](phases/phase-04-frontend-foundation.md#47-middleware) | [x] |



## Фаза 5 — Frontend: экраны



| ID | 👤 | Шаг | Статус |

|----|:--:|-----|--------|

| 5.1 | | [Login / session](phases/phase-05-frontend-pages.md#51-login) | [x] |

| 5.2 | | [Каталог: сетка и карточка](phases/phase-05-frontend-pages.md#52-каталог-сетка) | [x] |

| 5.3 | ✓ | [Каталог: панель фильтров](phases/phase-05-frontend-pages.md#53-каталог-фильтры) · [инструкция 👤 5.2–5.3](owner-verification-gates.md#-5253--каталог-и-фильтры) | [x] |

| 5.4 | | [Карточка товара](phases/phase-05-frontend-pages.md#54-товар) | [x] |

| 5.5 | | [Корзина](phases/phase-05-frontend-pages.md#55-корзина) | [x] |

| 5.6 | ✓ | [Checkout + слот доставки](phases/phase-05-frontend-pages.md#56-checkout) · [инструкция 👤](owner-verification-gates.md#-56--checkout) | [x] |

| 5.7 | | [История заказов](phases/phase-05-frontend-pages.md#57-заказы-список) | [x] |

| 5.8 | ✓ | [Детали заказа и статусы](phases/phase-05-frontend-pages.md#58-заказ-детали) · [инструкция 👤](owner-verification-gates.md#-58--детали-заказа) | [x] |

| 5.9 | | [Профиль и контрагент](phases/phase-05-frontend-pages.md#59-профиль) | [x] |

| 5.10 | | [Transit / цветы в пути](phases/phase-05-frontend-pages.md#510-transit) | [x] |
| 5.11 | ✓ | [Юридические тексты (юрист)](phases/phase-05-frontend-pages.md#511-юридические-тексты-юрист--владелец-) · [чек-лист](../documentation/01_business/04_legal_compliance_checklist_rf.md) | [~] |
| 5.12 | | [Legal-страницы и футер](phases/phase-05-frontend-pages.md#512-legal-страницы-и-футер) | [x] |
| 5.13 | ✓ | [Cookie-баннер](phases/phase-05-frontend-pages.md#513-cookie-баннер-и-хранение-согласия) · [инструкция 👤](owner-verification-gates.md#-511513--юридический-блок-сайта) | [~] |
| 5.14 | ✓ | [Epic E01: `/welcome` + `/admin`](phases/phase-05-frontend-pages.md#514-epic-e01--welcome--admin) · [эпик](../documentation/planning/epic_e01_b2b_access_admin_and_first_login.md) · B11 | [~] |

> **Epic E01 (B11):** шаги **3.9** + **5.14** закрываются вместе по DoD эпика (не дробить релизом «только welcome»).  
> **Реальные клиенты E01:** после **12.11** (контрагенты из 1С, [`epic L02`](../documentation/planning/epic_l02_business_logic_decisions.md) §3).



> **Примечание:** шаги 5.2 и 5.3 закрываются одной 👤-проверкой «Каталог + фильтры» после готовности **5.3**.  
> **Юридический блок:** **5.11** 👤 (тексты) → **5.12** (код) → **5.13** 👤 (баннер + приёмка на staging).



## Фаза P — Pre-1C gate (до фазы 6)



| ID | 👤 | Шаг | Статус |

|----|:--:|-----|--------|

| P.1 | | [Server-side цены заказа](phases/phase-pre1c-gates.md#p1-server-side-цены-при-создании-заказа-b1) · [аудит](../documentation/planning/pre1c_ux_audit_2026-06-18.md) | [ ] |

| P.2 | | [`manager_comment` / rejected UX](phases/phase-pre1c-gates.md#p2-manager_comment-и-отклонённый-заказ-b2) | [ ] |

| P.3 | | [`is_canceled` на строках заказа](phases/phase-pre1c-gates.md#p3-is_canceled-на-строках-заказа-b3) | [ ] |

| P.4 | | [Лимит предзаказа в UI](phases/phase-pre1c-gates.md#p4-лимит-предзаказа-в-ui-b4) | [ ] |

| P.5 | | [Refresh сессии `/api/me`](phases/phase-pre1c-gates.md#p5-refresh-сессии-на-apime-m1) | [ ] |

| P.6 | | [Session hint vs access cookie](phases/phase-pre1c-gates.md#p6-согласование-session-hint-и-access-cookie-m2) | [ ] |

| P.7 | | [401 `reason` на всех маршрутах](phases/phase-pre1c-gates.md#p7-единый-mapping-reason-при-401-m3) | [ ] |

| P.8 | | [Ошибки enrich корзины](phases/phase-pre1c-gates.md#p8-ошибки-обогащения-корзины-m4--связь-126) | [ ] |

| P.9 | | [Расширить `resolve-links`](phases/phase-pre1c-gates.md#p9-расширить-resolve-links-m5) | [ ] |

| P.10 | | [Checkout: 0 контрагентов + clientId](phases/phase-pre1c-gates.md#p10-checkout-ноль-контрагентов--race-clientid-m6-m12) | [ ] |

| P.11 | | [Русские ошибки заказа](phases/phase-pre1c-gates.md#p11-русские-сообщения-ошибок-заказа-m7) | [ ] |

| P.12 | | [Поле `delivery_address`](phases/phase-pre1c-gates.md#p12-отдельное-поле-delivery_address-m8) | [ ] |

| P.13 | | [Admin guard](phases/phase-pre1c-gates.md#p13-admin-усиление-guard-m9) | [ ] |

| P.14 | | [Admin create-user errors](phases/phase-pre1c-gates.md#p14-admin-create-user-обработка-ошибок-поиска-m10) | [ ] |

| P.15 | | [Welcome preview через BFF](phases/phase-pre1c-gates.md#p15-welcome-preview-кода-через-bff-m11) | [ ] |

| P.16 | | [Предупреждение checkout (L02 A1)](phases/phase-pre1c-gates.md#p16-предупреждение-перед-checkout-l02--a1) · [12.2](phases/phase-12-business-logic.md#122-предупреждение-перед-checkout-a1) | [ ] |

| P.17 | | [Баннер изменений заказа (L02 B3)](phases/phase-pre1c-gates.md#p17-баннер-изменений-заказа-l02--b3) · [12.4](phases/phase-12-business-logic.md#124-изменения-заказа-баннер--тексты-b3-) | [ ] |

| P.18 | | [Корзина гибрид (L02 C1c)](phases/phase-pre1c-gates.md#p18-корзина-гибрид-local--server-l02--c1c) · [12.5](phases/phase-12-business-logic.md#125-корзина-гибрид-localstorage--server-c1c) | [ ] |

| P.19 | | [UX polish (minor)](phases/phase-pre1c-gates.md#p19-ux-polish-minor-batch) | [ ] |

| P.21 | | [Open redirect `//` блок](phases/phase-pre1c-gates.md#p21-open-redirect-блок--в-from-sech1) · [security](../documentation/planning/pre1c_security_audit_2026-06-18.md) | [ ] |

| P.22 | | [Fitting-room AI: auth + BFF + SSRF](phases/phase-pre1c-gates.md#p22-fitting-room-ai-auth--bff--ssrf-sech3) | [ ] |

| P.23 | | [Prod secrets fail-fast](phases/phase-pre1c-gates.md#p23-prod-secrets-fail-fast-sech5) | [ ] |

| P.24 | | [Отключить `/docs` /metrics в prod](phases/phase-pre1c-gates.md#p24-отключить-docs-и-metrics-в-prod-secm1) | [ ] |

| P.25 | | [Access-code HMAC pepper](phases/phase-pre1c-gates.md#p25-access-code-hash-hmac--pepper-secm2) | [ ] |

| P.26 | | [Sanitize legal markdown](phases/phase-pre1c-gates.md#p26-sanitize-legal-markdown-html-secm3) | [ ] |

| P.27 | | [CSP / HSTS hardening](phases/phase-pre1c-gates.md#p27-csp--hsts-hardening-secm4) | [ ] |

| P.28 | | [BFF Origin check + proxy](phases/phase-pre1c-gates.md#p28-bff-origin-check--proxy-tighten-secm5) | [ ] |

| P.29 | | [Welcome: убрать code из URL](phases/phase-pre1c-gates.md#p29-welcome-убрать-code-из-url-secm6) | [ ] |

| P.30 | | [Security integration tests](phases/phase-pre1c-gates.md#p30-security-integration-tests-secm9) | [ ] |

| P.31 | ✓ | [Каталог: auth model](phases/phase-pre1c-gates.md#p31-каталог-auth-model--sech6) | [ ] |

| P.32 | | [Sync API service auth design](phases/phase-pre1c-gates.md#p32-sync-api-service-auth-design-secm8) | [ ] |

| P.20 | ✓ | [Sign-off pre-1C](phases/phase-pre1c-gates.md#p20-sign-off-pre-1c-) · [инструкция 👤](owner-verification-gates.md#-p20--sign-off-pre-1c) | [ ] |



> **Блокер фазы 6:** **6.1** не начинать, пока **P.1–P.19**, **P.21–P.32** не `[x]` и **P.20** не подтверждён 👤.  
> **Аудиты:** [UX](../documentation/planning/pre1c_ux_audit_2026-06-18.md) · [Security](../documentation/planning/pre1c_security_audit_2026-06-18.md).



## Фаза 6 — EPF 1С



| ID | 👤 | Шаг | Статус |

|----|:--:|-----|--------|

| 6.1 | | [Сценарии и разбиение модулей](phases/phase-06-epf-1c.md#61-сценарии) | [ ] |

| 6.2 | | [Идемпотентность обработки](phases/phase-06-epf-1c.md#62-идемпотентность) | [ ] |

| 6.3 | | [Логи и request_id](phases/phase-06-epf-1c.md#63-логи) | [ ] |

| 6.4 | ✓ | [UX формы оператора](phases/phase-06-epf-1c.md#64-форма) · [инструкция 👤](owner-verification-gates.md#-64--форма-оператора-1с) | [ ] |

| 6.5 | ✓ | [Локальный чеклист EPF](phases/phase-06-epf-1c.md#65-локальная-проверка) · [инструкция 👤](owner-verification-gates.md#-65--сквозная-интеграция) | [ ] |
| 6.6 | | [Доп. реквизит упаковки на форме номенклатуры](phases/phase-06-epf-1c.md#66-доп-реквизит-упаковки-на-форме-номенклатуры-1сунф) | [ ] |



## Фаза 7 — Тестирование



| ID | 👤 | Шаг | Статус |

|----|:--:|-----|--------|

| 7.1 | | [Каталог тестовых данных](phases/phase-07-testing.md#71-данные) | [ ] |

| 7.2 | | [Unit + integration backend/EPF](phases/phase-07-testing.md#72-integration) | [x] |

| 7.3 | | [Frontend unit/component](phases/phase-07-testing.md#73-frontend-unit) | [ ] |

| 7.4 | | [E2E Playwright](phases/phase-07-testing.md#74-e2e) | [x] |

| 7.5 | | [Regression набор](phases/phase-07-testing.md#75-regression) | [~] |



## Фаза 8 — Staging и UAT



| ID | 👤 | Шаг | Статус |

|----|:--:|-----|--------|

| 8.1 | | [Развёртывание staging-контура](phases/phase-08-staging-uat.md#81-staging) | [!] |

| 8.2 | ✓ | [Smoke-пакет](phases/phase-08-staging-uat.md#82-smoke) · [инструкция 👤](owner-verification-gates.md#-82--staging-smoke) | [~] |

| 8.3 | ✓ | [UAT по ролям](phases/phase-08-staging-uat.md#83-uat) · [инструкция 👤](owner-verification-gates.md#-83--uat) | [ ] |

| 8.4 | | [Recovery-сценарии](phases/phase-08-staging-uat.md#84-recovery) | [~] |



## Фаза 9 — CI/CD



| ID | 👤 | Шаг | Статус |

|----|:--:|-----|--------|

| 9.1 | | [Пайплайн validate → test → build](phases/phase-09-cicd.md#91-pipeline) | [~] |

| 9.2 | | [Security gates](phases/phase-09-cicd.md#92-security) | [ ] |

| 9.3 | | [Deploy staging + approve-prod](phases/phase-09-cicd.md#93-deploy) | [ ] |

| 9.4 | | [Dry-run релиза](phases/phase-09-cicd.md#94-dry-run) | [ ] |



## Фаза 10 — Production



| ID | 👤 | Шаг | Статус |

|----|:--:|-----|--------|

| 10.1 | | [Pre-prod checklist и rollback](phases/phase-10-production.md#101-pre-prod) | [ ] |

| 10.2 | ✓ | [Deploy + post-deploy smoke](phases/phase-10-production.md#102-deploy) · [инструкция 👤](owner-verification-gates.md#-102--production-post-deploy) | [ ] |

| 10.3 | | [Гиперкар 24–72ч и закрытие релиза](phases/phase-10-production.md#103-hypercare) | [ ] |



## Фаза 11 — Architecture hardening



| ID | 👤 | Шаг | Статус |

|----|:--:|-----|--------|

| 11.1 | | [ADR и реестр кэша](phases/phase-11-architecture-hardening.md#111-adr-и-реестр-кэша) | [x] |

| 11.2 | | [Quick wins frontend кэш](phases/phase-11-architecture-hardening.md#112-quick-wins-frontend-кэш) | [x] |

| 11.3 | ✓ | [ADR сессия BFF-lite](phases/phase-11-architecture-hardening.md#113-adr-сессия-bff-lite) · [инструкция 👤](owner-verification-gates.md#-113--модель-сессии-bff-lite) | [x] |

| 11.4 | | [Route Handlers auth](phases/phase-11-architecture-hardening.md#114-route-handlers-auth) | [x] |

| 11.5 | ✓ | [Проверка входа и сессии](phases/phase-11-architecture-hardening.md#115-проверка-входа-и-сессии) · [инструкция 👤](owner-verification-gates.md#-115--вход-и-сессия-httponly) | [x] |

| 11.6 | | [HTTP Cache-Control backend](phases/phase-11-architecture-hardening.md#116-http-cache-control-backend) | [x] |

| 11.7 | | [SSR главная и FAQ](phases/phase-11-architecture-hardening.md#117-ssr-главная-и-faq) | [x] |

| 11.8 | ✓ | [Проверка SSR главная/FAQ](phases/phase-11-architecture-hardening.md#118-проверка-ssr-главнаяfaq) · [инструкция 👤](owner-verification-gates.md#-118--ssr-главная-и-faq) | [x] |

| 11.9 | | [SSR каталог волна 2](phases/phase-11-architecture-hardening.md#119-ssr-каталог-волна-2) | [x] |

| 11.10 | ✓ | [Redis на staging](phases/phase-11-architecture-hardening.md#1110-redis-на-staging) · [инструкция 👤](owner-verification-gates.md#-1110--redis-на-staging) | [x] |

| 11.11 | | [Индексы БД и baseline](phases/phase-11-architecture-hardening.md#1111-индексы-бд-и-baseline) | [x] |

| 11.12 | ✓ | [Sign-off архитектуры](phases/phase-11-architecture-hardening.md#1112-sign-off-архитектуры) · [инструкция 👤](owner-verification-gates.md#-1112--sign-off-фазы-11) | [x] |



> **Решения PO 2026-06-10:** HttpOnly BFF (Next), Redis на staging без кэша остатков, SSR сначала главная+FAQ, остатки только из PostgreSQL. См. вводный блок в [`phase-11-architecture-hardening.md`](phases/phase-11-architecture-hardening.md).

> **Фаза 11 закрыта 2026-06-10** — PO sign-off на 11.12; ADR-010/011, baseline каталога в [`catalog_query_baseline.md`](../documentation/planning/catalog_query_baseline.md).

> **8.1 отложен (2026-06-10):** контейнеры / Dokploy / Docker Compose на VPS — позже. Smoke/UAT (8.2–8.3) временно на **локальном** `dev:restart` + `staging_smoke_api.ps1`. Артефакты compose в репо сохранены.

> **Инфраструктура prod (2026-06-22):** зафиксирована в [`20_production_infrastructure_decision.md`](../documentation/04_operations/20_production_infrastructure_decision.md) — **Yandex Cloud:** App VPS (web+api+redis+nginx) + **Managed PostgreSQL** (отдельно, без public IP) + **Object Storage STANDARD + CDN** (фото); 1С вне облака. Шаги **8.1**, **12.12**, **10.1** ссылаются на документ **20**.

> **Фаза 12 (2026-06-18):** решения PO по бизнес-логике v2 — эпик [`epic_l02_business_logic_decisions.md`](../documentation/planning/epic_l02_business_logic_decisions.md). Staging VPS (**12.12**) — непосредственно перед prod (**G1c**). Реальные клиенты E01 — после **12.11** (контрагенты из 1С).



## Фаза 12 — Бизнес-логика v2 (решения PO)



| ID | 👤 | Шаг | Статус |

|----|:--:|-----|--------|

| 12.1 | ✓ | [Sign-off решений PO](phases/phase-12-business-logic.md#121-sign-off-решений-po-) · [эпик](../documentation/planning/epic_l02_business_logic_decisions.md) | [~] |

| 12.2 | | [Предупреждение перед checkout (A1)](phases/phase-12-business-logic.md#122-предупреждение-перед-checkout-a1) | [ ] |

| 12.3 | | [UX отклонённого заказа (B2)](phases/phase-12-business-logic.md#123-ux-отклонённого-заказа-b2) | [ ] |

| 12.4 | ✓ | [Изменения заказа: баннер + тексты (B3)](phases/phase-12-business-logic.md#124-изменения-заказа-баннер--тексты-b3-) · [инструкция 👤](owner-verification-gates.md#-124--изменения-заказа-b3) | [ ] |

| 12.5 | | [Корзина гибрид local + server (C1c)](phases/phase-12-business-logic.md#125-корзина-гибрид-localstorage--server-c1c) | [ ] |

| 12.6 | | [Предупреждения об остатках в корзине (C2)](phases/phase-12-business-logic.md#126-предупреждения-об-остатках-в-корзине-c2) | [ ] |

| 12.7 | | [Admin RBAC: codes_only vs full (D3)](phases/phase-12-business-logic.md#127-admin-rbac-codes_only-vs-full-d3) | [ ] |

| 12.8 | | [Ручной экспорт заказа в 1С (B1c этап 1)](phases/phase-12-business-logic.md#128-ручной-экспорт-заказа-в-1с-b1c-этап-1) | [ ] |

| 12.9 | | [Rate limiting публичных API (F1)](phases/phase-12-business-logic.md#129-rate-limiting-публичных-api-f1) | [ ] |

| 12.10 | | [Автоочередь outgoing + sync (B1c этап 2)](phases/phase-12-business-logic.md#1210-автоочередь-outgoing--sync-response-b1c-этап-2) · после [фазы 6](phases/phase-06-epf-1c.md) | [ ] |

| 12.11 | ✓ | [Gate: контрагенты только из 1С (D1d)](phases/phase-12-business-logic.md#1211-gate-контрагенты-только-из-1с-d1d) · блокер 👤 E01 на реальных клиентах | [ ] |

| 12.12 | ✓ | [Staging VPS + pre-deploy чеклист SVA (G1)](phases/phase-12-business-logic.md#1212-staging-vps--pre-deploy-чеклист-sva-g1-) · [инструкция 👤](owner-verification-gates.md#-1212--staging-pre-deploy-l02) | [ ] |



> **Порядок:** после **12.1** параллельно **12.2–12.7**, **12.9**; **12.8** после **12.3**; **12.10–12.11** после **фазы 6**; **12.12** перед **фазой 10**.



## Фаза 13 — Админ CMS (контент сайта)



| ID | 👤 | Шаг | Статус |

|----|:--:|-----|--------|

| 13.1 | | [OpenAPI admin/content](phases/phase-13-content-admin.md#131-контракт-openapi-cm1) · [эпик E02](../documentation/planning/epic_e02_staff_content_admin_cms.md) | [x] |

| 13.2 | | [Backend CRUD товары/категории/FAQ](phases/phase-13-content-admin.md#132-backend-crud-товаров-категорий-faq-cm2) | [x] |

| 13.3 | | [Backend загрузка фото](phases/phase-13-content-admin.md#133-backend-загрузка-и-управление-фото-cm3) | [x] |

| 13.4 | | [Frontend shell v2](phases/phase-13-content-admin.md#134-frontend-shell-v2-и-навигация-cm4) | [x] |

| 13.5 | | [UI список товаров](phases/phase-13-content-admin.md#135-ui-список-товаров-cm5) | [x] |

| 13.6 | ✓ | [UI карточка товара + фото](phases/phase-13-content-admin.md#136-ui-карточка-товара-и-фото-cm6-) · [инструкция 👤](owner-verification-gates.md#-136--карточка-товара-и-фото-cms) | [x] |

| 13.7 | | [UI редактор FAQ](phases/phase-13-content-admin.md#137-ui-редактор-faq-cm7) | [x] |

| 13.8 | | [Категории, обзор, guide 19](phases/phase-13-content-admin.md#138-категории-обзор-документация-cm8) | [x] |

| 13.9 | | [Баннеры главной (опционально)](phases/phase-13-content-admin.md#139-баннеры-главной-опционально-post-mvp) | [x] |

| 13.10 | ✓ | [Закрытие фазы CMS](phases/phase-13-content-admin.md#1310-закрытие-фазы) · [инструкция 👤](owner-verification-gates.md#-1310--закрытие-фазы-cms) | [ ] |



> **Порядок:** после **12.7** (RBAC) и E01; **13.1** → **13.2+13.3** ∥ **13.4** → **13.5–13.8**; **13.6** после **13.3**.



---



**Всего шагов:** 121 · **с проверкой владельцем 👤:** 30  

**Последнее обновление плана:** 2026-06-28 (фаза 13: админ CMS контента)



### Журнал 👤-подтверждений (заполняйте вручную или агент по вашему ответу)



| ID | Дата | Результат | Комментарий |

|----|------|-----------|-------------|

| 0.2 | 2026-05-15 | OK | PO: да, build/lint/dev |
| 1.3 | 2026-05-15 | OK | PO: да; **напоминание:** повторная сверка статусов/переходов с EPF при фазе 6 (выгрузка/загрузка) |
| 1.6 | 2026-05-15 | OK | PO: контракт v1 принят 2026-05-15 |
| 2.1 | 2026-05-15 | OK | PO: pgAdmin 5433 OK |
| 2.2 | 2026-05-15 | OK | alembic 20260515_0001, БД sva |
| 2.3 | 2026-05-15 | OK | RLS 0002, sva_api 0003, run_rls_test.py 1/1/0 |
| 2.4 | 2026-05-15 | OK | seed demo/SvaDemo_2026!, 16 products, verify_seed OK |
| 3.1 | 2026-05-15 | OK | FastAPI /health, /docs = openapi v1 yaml |
| 3.2 | 2026-05-20 | OK | login/refresh/logout, pytest test_auth 7/7 |
| 3.3 | 2026-05-20 | OK | GET catalog + detail, фильтры AND, pytest 5/5 |
| 3.4 | 2026-05-20 | OK | client-only cart (Zustand); checkout via POST /orders |
| 3.5 | 2026-05-20 | OK | orders CRUD+status+manager-contact, pytest 8/8, alembic 0006 |
| 3.6 | 2026-05-20 | OK | GET catalog/transit, in_transit, preorder order |
| 3.7 | 2026-05-20 | OK | exception_handlers, envelope + X-Request-ID |
| 3.8 | 2026-05-20 | OK | PO: да; pytest smoke + smoke_api.py + Swagger HTTP OK |
| 4.1 | 2026-05-20 | OK | react-query, zustand, zod, shadcn init, npm run build |
| 4.2 | 2026-05-20 | OK | openapi-typescript + openapi-fetch, generate:api, Order types |
| 5.1 | 2026-05-20 | OK | login form, loginAndVerify, redirect /catalog, data-testid login-submit |
| 5.2 | 2026-05-20 | OK | catalog grid, React Query, Product.link_id, Zustand add, skeleton/empty |
| 5.3 | 2026-05-20 | tech | filters panel, URL sync, mobile sheet, API query params (👤 5.2–5.3 pending) |
| 5.4 | 2026-05-20 | OK | PDP gallery stub, sticky buy box, tabs, 404, cart add, mobile bar |
| 5.5 | 2026-05-20 | OK | cart Zustand, +/- remove, live total, empty→catalog, checkout CTA |
| 5.6 | 2026-05-20 | tech | checkout form, delivery slot, POST orders, manager_contact (👤 pending) |
| 5.8 | 2026-06-10 | OK | PO: да; timeline, состав, изменения на /orders |
| 11.3 | 2026-06-10 | OK | PO: ADR-011 HttpOnly BFF Accepted |
| 11.5 | 2026-06-10 | OK | PO: login/logout HttpOnly cookies |
| 11.8 | 2026-06-10 | OK | PO: SSR главная + FAQ |
| 11.10 | 2026-06-10 | OK | PO: Redis facets/FAQ/stats, без stock |
| 11.12 | 2026-06-10 | OK | PO: фаза 11 завершена, sign-off архитектуры |
| 12.1 | 2026-06-18 | tech | PO: опрос A1–G1 зафиксирован в epic_l02; 👤 formal sign-off pending |
| | | | |


