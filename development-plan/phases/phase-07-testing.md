# Фаза 7 — Тестирование

**Цель фазы:** автоматизированные гейты + regression перед staging.

**Предусловия:** фазы 3–6 в минимально рабочем виде.

---

## 7.1 Данные

**Документы:** `documentation/04_operations/10_testing_and_quality_strategy.md`

**Действия:**
1. Папка `tests/fixtures/`: valid order, invalid order, status conflict, max items.
2. README в fixtures: назначение каждого файла.

**Проверки:**
- [ ] Fixtures версионируются в git
- [ ] Нет реальных ПДн

**Дальше:** → **7.2**

---

## 7.2 Integration

**Действия:**
1. pytest: API + БД; тесты маппинга статусов.
2. Тесты EPF (если доступен 1С test base) или contract tests JSON.

**Проверки:**
- [ ] Покрыты все переходы из `status_transition_matrix.md`
- [ ] Падение теста блокирует merge (настроить в фазе 9)

**Дальше:** → **7.3**

---

## 7.3 Frontend unit

**Действия:**
1. Vitest: formatters, cart store, filter query builder.
2. RTL: форма checkout validation.

**Проверки:**
- [ ] Coverage критичных stores ≥ согласованного порога (зафиксируйте в QA doc)

**Дальше:** → **7.4**

---

## 7.4 E2E

**Документы:** `08_frontend_nextjs_architecture.md` (Testing); release_checklist

**Действия:**
1. Playwright: login → catalog → cart → checkout → orders.
2. `data-testid` из фазы 5.

**Проверки:**
- [ ] E2E стабилен 3 прогона подряд на staging
- [ ] Скриншоты при падении сохраняются в CI artifact

**Дальше:** → **7.5**

---

## 7.5 Regression

**Действия:**
1. Набор REG-001… из прошлых багов.
2. Связь тест ↔ user story ID из `user_stories_full.md`.

**Проверки:**
- [ ] REG прогоняется в CI на `main` и release branch
- [ ] Отчёт junit/allure доступен команде

**Дальше:** → [Фаза 8](phase-08-staging-uat.md)
