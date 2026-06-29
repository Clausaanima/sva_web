# Фаза 10 — Production

**Цель фазы:** безопасный релиз и стабильный гиперкар.

**Предусловия:** фаза 9, UAT sign-off.

---

## 10.1 Pre-prod

**Документы:** `documentation/planning/web_production_roadmap.md` (этап 7); `release_checklist.md`; `documentation/04_operations/20_production_infrastructure_decision.md`

**Инфраструктура prod (канон):** Yandex Cloud — App VPS (8 vCPU / 16 GB) + Managed PostgreSQL (4 vCPU, 50–100 GB SSD) + Object Storage STANDARD + CDN; Redis на App VPS. См. чеклист **INF-01…INF-12** в документе **20**.

**Действия:**
1. Backup БД (PITR) и конфигов; rollback point.
2. Release notes, тег версии.
3. Тот же артефакт, что на staging (без пересборки).
4. Фото каталога в Object Storage; URL в БД — не `public/catalog/` на VPS.
5. Prod-секреты (JWT, DATABASE_URL, S3 keys) — Lockbox или `.env`, не в git.

**Проверки:**
- [ ] Rollback инструкция проверена на staging
- [ ] Change-record утверждён
- [ ] Спецификация §3 документа **20** выполнена или явные отклонения зафиксированы PO

**Дальше:** → **10.2**

---

## 10.2 Deploy

**Действия:**
1. Deploy в релизное окно.
2. Post-deploy smoke 30 мин: auth, sync, order, alerts.

**Проверки:**
- [ ] Smoke prod зелёный
- [ ] Нет Sev-1/Sev-2 в первые 30 мин

**Дальше:** → **10.3**

---

## 10.3 Гиперкар

**Документы:** `documentation/04_operations/12_operations_support_and_roadmap.md`

**Действия:**
1. 24–72 ч: очереди, latency sync, ошибки, SLA.
2. Финальный отчёт релиза; закрытие гиперкара.
3. Ретро → backlog (фаза 8 roadmap этап 8).

**Проверки:**
- [ ] SLA sync соблюдён
- [ ] Нет потерянных заказов
- [ ] Система передана в эксплуатацию

**Готово когда:** релиз R1 формально закрыт.
