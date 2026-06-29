# Фаза 1 — Контракты и freeze

**Цель фазы:** зафиксировать `v1` API, статусы, очереди 1С; убрать TBD; получить sign-off.

**Предусловия:** фаза 0.

**Следующая фаза:** [Фаза 2 — БД](phase-02-database.md) (параллельно можно готовить каркас backend после **1.3**).

---

## 1.1 Ревью OpenAPI

**Документы:**
- `documentation/05_appendix/openapi_sva_v1.yaml`
- `documentation/03_integration/06_backend_endpoints_catalog.md`
- `documentation/02_architecture/SVA_web_master_documentation.md` (§8)

**Действия:**
1. Пройдите все path в OpenAPI — сверьте с каталогом markdown (метод, path, auth).
2. Проверьте обязательные поля: `delivery_date`, `delivery_slot`, `manager_contact`, `OrderSyncResponse.changes`.
3. Зафиксируйте расхождения в черновике (перед шагом 1.2).

**Проверки:**
- [ ] Каждый path из каталога есть в OpenAPI или помечен deprecated с датой
- [ ] Схемы ошибок используют единый `ErrorResponse`
- [ ] Версионирование (`X-API-Version` или prefix) описано

**Артефакты:** список расхождений (временный) → шаг 1.2.

**Дальше:** → **1.2**

---

## 1.2 Conflict log

**Документы:**
- `documentation/05_appendix/api_contract_conflict_log.md`

**Действия:**
1. Для каждого расхождения из 1.1 добавьте строку в conflict log (ID, severity, decision).
2. Исправьте OpenAPI или каталог — не оставляйте Critical/Major открытыми.
3. Закройте строки со статусом `Closed` только после merge правок.

**Проверки:**
- [ ] Нет открытых `Critical` / `Major` в conflict log
- [ ] Release gate из conflict log согласован с командой

**Дальше:** → **1.3**

---

## 1.3 Матрица статусов

**Документы:**
- `documentation/02_architecture/SVA_web_master_documentation.md` (жизненный цикл заказа)
- `documentation/01_business/02_requirements_moscow.md` (Must: слот доставки, менеджер)

**Действия:**
1. **Создайте** `documentation/03_integration/status_transition_matrix.md` (если отсутствует):
   - таблица статусов;
   - допустимые переходы web → 1С и обратно;
   - запрещённые переходы и реакция API (HTTP + business code);
   - приоритет при конфликте (кто master после `sent_to_manager`).
2. Сверьте enum статусов в OpenAPI с матрицей.
3. Обновите master при необходимости **сначала master**, потом матрицу.

**Проверки:**
- [ ] Нет статуса в OpenAPI, которого нет в матрице
- [ ] После `sent_to_manager` запрещён downgrade без явного сценария
- [ ] `preorder` и обычный заказ разведены в переходах

**Артефакты:** `documentation/03_integration/status_transition_matrix.md`

**👤 Проверка владельцем:** [`owner-verification-gates.md`](../owner-verification-gates.md#-13--матрица-статусов-заказа)

**Дальше:** → **1.4**

---

## 1.4 Файловые очереди

**Документы:**
- `documentation/03_integration/07_epf_sync_postgresql_spec.md`
- `documentation/03_integration/07_1c_sync_strategy.md`
- `integration/1c/epf/СинхронизацияСPostgreSQL/Ext/ObjectModule.bsl`

**Действия:**
1. **Создайте** `documentation/03_integration/contract_v1.md` (раздел «Файловый обмен»):
   - структура каталогов `in` / `processed` / `error`;
   - именование файлов;
   - UTF-8, атомарная запись/перенос;
   - формат error-артефакта (`request_id`, код, timestamp).
2. Сверьте с реализацией в EPF — расхождения в conflict log или правка EPF.

**Проверки:**
- [ ] Оператор может по документу найти файл ошибки и понять действие
- [ ] `request_id` сквозной в логах EPF и API

**Артефакты:** `documentation/03_integration/contract_v1.md`

**Дальше:** → **1.5**

---

## 1.5 Release checklist

**Документы:**
- `documentation/05_appendix/acceptance_checklist.md`
- `documentation/planning/web_production_roadmap.md` (этап 1)

**Действия:**
1. **Создайте** `documentation/03_integration/release_checklist.md`:
   - release-blocking smoke (список с ID);
   - UAT-минимум по ролям: buyer, manager, operator;
   - go/no-go критерии.
2. Свяжите пункты с шагами фаз 7–8 в `development-plan/`.

**Проверки:**
- [ ] Каждый blocking-пункт имеет владельца и способ проверки
- [ ] UAT ссылается на user stories из `05_appendix/user_stories_full.md`

**Артефакты:** `documentation/03_integration/release_checklist.md`

**Дальше:** → **1.6**

---

## 1.6 Sign-off

**Документы:** все артефакты 1.1–1.5.

**Действия:**
1. Проведите ревью с: Product Owner, backend, 1С, integration.
2. В `contract_v1.md` добавьте: версия `v1`, дата, список подписантов/ролей.
3. Запишите в `documentation/01_business/01_change_log.md` (MINOR) факт freeze.

**Проверки:**
- [ ] Нет TBD/TODO в контрактных файлах фазы 1
- [ ] OpenAPI помечен как frozen для R1 (комментарий или tag `1.0.0`)
- [ ] Команда согласна не менять breaking без MAJOR

**Готово когда:** sign-off задокументирован **и** владелец подтвердил 👤.

**👤 Проверка владельцем:** [`owner-verification-gates.md`](../owner-verification-gates.md#-16--sign-off-контрактов-v1)

**Дальше:** → [Фаза 2](phase-02-database.md) **2.1** и/или [Фаза 3](phase-03-backend.md) **3.1**
