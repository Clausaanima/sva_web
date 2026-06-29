# Фаза 0 — Ориентация

**Цель фазы:** каждый участник понимает, где что лежит, и может запустить frontend локально.

**Следующая фаза:** [Фаза 1 — Контракты](phase-01-contracts.md)

---

## 0.1 Карта репозитория

**Цель:** понять границы `site/`, `integration/`, `documentation/`, `development-plan/`.

**Предусловия:** доступ к репозиторию.

**Документы (прочитать):**
- `README.md` (корень)
- `documentation/00_docs_index.md`
- `development-plan/references/file-index.md`

**Действия:**
1. Откройте `README.md` и сопоставьте папки с вашей ролью (frontend / backend / 1С).
2. Прочитайте `documentation/00_docs_index.md` — найдите master-документ и правило SyncWithMaster.
3. Откройте `documentation/02_architecture/SVA_web_master_documentation.md` — просмотрите оглавление (разделы 4, 6, 8, 10, 15).
4. Убедитесь, что понимаете: **канон UI** = `documentation/06_page_descriptions/` + `documentation/07_style_guide/`.
5. Отметьте в `PROGRESS.md` ID `0.1` после проверок.

**Проверки:**
- [ ] Могу назвать путь к OpenAPI, EPF, frontend, master-документу без подсказки
- [ ] Понимаю разницу `documentation/planning/` (обзор) и `development-plan/` (пошаговые шаги)
- [ ] Знаю, что `project/database/scripts/` — черновики, не prod-миграции

**Артефакты:** нет (только знание).

**Готово когда:** пройдены все проверки.

**Дальше:** → **0.2**

---

## 0.2 Локальное окружение

**Цель:** запустить `site/frontend` на `http://localhost:3000`.

**Предусловия:** шаг **0.1**.

**Документы:**
- `site/frontend/README.md`
- `documentation/02_architecture/ADR-005_nextjs_frontend.md` (требования Node)

**Действия:**
1. Установите **Node.js ≥ 22.6** (`node -v`).
2. `cd site/frontend`
3. `npm install`
4. Скопируйте `.env.example` → `.env.local`, задайте `NEXT_PUBLIC_API_URL=http://localhost:8000` (даже если API ещё нет).
5. `npm run dev` — откройте браузер.
6. `npm run build` и `npm run lint` — убедитесь, что проходят без ошибок.

**Проверки:**
- [ ] `npm run dev` показывает placeholder SVA
- [ ] `npm run build` завершается с exit code 0
- [ ] `npm run lint` без ошибок
- [ ] `.env.local` в `.gitignore`, не коммитится

**Артефакты:** локальный `.env.local` (не в git).

**Готово когда:** build + lint зелёные **и** владелец подтвердил 👤.

**👤 Проверка владельцем:** [`owner-verification-gates.md`](../owner-verification-gates.md#-02--локальное-окружение) — агент присылает handoff, ждёт ваш ответ.

**Дальше:** → [Фаза 1](phase-01-contracts.md) шаг **1.1**
