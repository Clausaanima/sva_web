# Фаза 8 — Staging и UAT

**Цель фазы:** предпрод подтверждает готовность к CI/CD prod.

**Предусловия:** фаза 7, артефакты фазы 1.5.

---

## 8.1 Staging

**Документы:** `documentation/04_operations/20_production_infrastructure_decision.md` (канон топологии); `documentation/04_operations/11_devops_deployment_and_observability.md`; `documentation/04_operations/staging_compose_runbook.md`

**Зафиксированная топология (2026-06-22, Yandex Cloud):**

- **App VPS** — Next.js + FastAPI + Redis + nginx (Docker Compose, без postgres в compose).
- **Managed PostgreSQL** — отдельный сервис, private network, без публичного IP.
- **Object Storage STANDARD + CDN** — фото каталога.
- **1С + EPF + очереди** — вне облака; VPN / whitelist на `/sync/*`.

Локально до VPS допустим `docker-compose.staging.yml` (postgres в compose). На VPS — та же логика, БД — managed.

**Действия:**
1. Поднять VPC; Managed PostgreSQL; App VPS по спецификации из §3 документа **20** (staging — уменьшенные классы §4).
2. Развернуть web + api + redis; подключить managed PG; настроить HTTPS.
3. Подключить 1С (EPF) + файловые очереди; секреты staging ≠ prod.

**Проверки:**
- [ ] Health всех сервисов зелёный (`staging-health.ps1`)
- [ ] App VPS ↔ PostgreSQL только по private IP
- [ ] Seed/staging data загружены
- [ ] CDN/бакет для фото (или явное исключение до 12.12 — зафиксировать в протоколе)

**Дальше:** → **8.2**

---

## 8.2 Smoke

**Документы:** `documentation/03_integration/release_checklist.md`

**Действия:**
1. Прогоните smoke 1–7 из `web_production_roadmap.md` этап 4.
2. Два последовательных зелёных прогона.

**Проверки:**
- [ ] Auth, catalog, order, sync, ping, queue, idempotency — OK
- [ ] Legal (если закрыты **5.12–5.13**): футер → `/privacy`, cookie-баннер, `/rekvizity`
- [ ] Протокол с датой и версией артефактов

**Дальше:** → **8.3**

---

## 8.3 UAT

**Документы:** `documentation/05_appendix/user_stories_full.md`

**Действия:**
1. Сессии: buyer, manager, operator.
2. Классификация замечаний blocking / non-blocking.

**Проверки:**
- [ ] Нет open blocking
- [ ] PO sign-off в протоколе UAT

**Дальше:** → **8.4**

---

## 8.4 Recovery

**Действия:**
1. API outage, битый файл в очереди, конфликт статусов.
2. Замер времени восстановления.

**Проверки:**
- [ ] Runbook из ops doc применим без разработчика
- [ ] Go/no-go записан для фазы 9

**Дальше:** → [Фаза 9](phase-09-cicd.md)
