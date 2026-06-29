# Фаза 9 — CI/CD

**Цель фазы:** production deploy только через пайплайн с гейтами.

**Предусловия:** фаза 8 go.

---

## 9.1 Pipeline

**Документы:** `documentation/04_operations/11_devops_deployment_and_observability.md`; ADR-005 (GitLab/self-hosted)

**Действия:**
1. Stages: `validate` → `test` → `build` → `deploy-staging` → `approve-prod` → `deploy-prod`.
2. Один артефакт образа/билда для staging и prod.

**Проверки:**
- [ ] PR не мержится при красных тестах
- [ ] OpenAPI validate в validate stage

**Дальше:** → **9.2**

---

## 9.2 Security

**Действия:**
1. secrets scan, dependency scan, schema validation.
2. Блокировка merge при critical findings.

**Проверки:**
- [ ] Нет секретов в git history (scan)
- [ ] Политика задокументирована в security standards

**Дальше:** → **9.3**

---

## 9.3 Deploy

**Действия:**
1. `approve-prod` с change-record (кто, когда, ссылка на тесты).
2. Запрет прямого deploy мимо пайплайна.

**Проверки:**
- [ ] Попытка deploy без approve отклонена
- [ ] Лог approve хранится 1+ год

**Дальше:** → **9.4**

---

## 9.4 Dry-run

**Действия:**
1. Полный прогон до approve-prod на release candidate.
2. Искусственно красный тест — prod blocked.

**Дальше:** → [Фаза 10](phase-10-production.md)
