# Pre-1C UX audit — пользовательские тонкости и узкие места

**Дата:** 2026-06-18  
**Статус:** открыт · **gate до фазы 6 (EPF 1С)**  
**Метод:** код-ревью frontend/backend + epic L02 + skills `web-quality-audit`, `accessibility`, `best-practices`  
**План закрытия:** [`development-plan/phases/phase-pre1c-gates.md`](../../development-plan/phases/phase-pre1c-gates.md)

---

## Зачем этот документ

До подключения 1С заказ на сайте станет **входными данными** для УНФ. Ошибки в web-контуре (цена с клиента, сессия, непонятные ошибки) превратятся в **ошибки в 1С** и звонки менеджеру.

**Правило:** фаза 6 **не начинается**, пока все пункты **Blocker** и **Major** ниже не закрыты (шаги **P.1–P.15** в PROGRESS).

---

## Сводка

| Severity | Кол-во | Статус |
|----------|--------|--------|
| **Blocker** | 4 | открыто |
| **Major** | 12 | открыто |
| **Minor** | 10 | открыто (можно после P.15, до 6.1) |

---

## Blocker — закрыть обязательно

### B1. Цена заказа доверяется браузеру

**Симптом:** клиент (или устаревшая корзина) отправляет `price_rub` → сервер сохраняет без сверки с каталогом.  
**Риск для 1С:** неверная сумма в `outgoing` JSON.  
**Файлы:** `site/backend/app/services/orders_service.py`, `schemas/orders.py`  
**Fix:** при `create_order` читать цену из БД; `PRICE_MISMATCH` при расхождении; пересчитать `total_amount_rub`.  
**Шаг плана:** **P.1**

### B2. `manager_comment` при отклонении — контракт есть, кода нет

**Симптом:** при `rejected` клиент не видит причину от 1С (поле в OpenAPI, нет в `OrderOut`/UI).  
**Риск:** менеджер объясняет вручную; дублирует epic L02 **12.3**.  
**Файлы:** OpenAPI, `orders_service.py`, `order-detail-panels.tsx`, `order-history-row.tsx`  
**Fix:** парсить из `status_history.details_json`; показать RU-текст + CTA менеджеру.  
**Шаг плана:** **P.2** (связан с **12.3**)

### B3. Отмена позиции из 1С (`is_canceled`) не доходит до UI

**Симптом:** фронт ждёт `is_canceled` на строках; backend не отдаёт.  
**Риск:** после sync клиент видит «лишние» позиции.  
**Файлы:** `order-lines-panel.tsx`, `schemas/orders.py`, `repositories/orders.py`  
**Fix:** OpenAPI → backend → UI; заполнять из `changes[]` / sync.  
**Шаг плана:** **P.3**

### B4. Лимит предзаказа только на checkout

**Симптом:** `max_preorder_quantity` проверяется в API, но не в каталоге/корзине.  
**Риск:** клиент набирает лишнее → ошибка в конце пути.  
**Файлы:** `product-detail-view.tsx`, `product-card.tsx`, `packing.ts`, `catalog.py` (resolve-links)  
**Fix:** cap в UI + поле в `resolve-links`.  
**Шаг плана:** **P.4**

---

## Major — закрыть до фазы 6

| ID | Область | Проблема | Шаг |
|----|---------|----------|-----|
| M1 | Сессия | `/api/me` без refresh → админка ломается через ~15 мин | **P.5** |
| M2 | Сессия | Middleware: `sva_session=1` 7 дней vs access 15 мин — проходишь gate, API 401 | **P.6** |
| M3 | Auth | 401 redirect без `reason` для checkout/orders/profile | **P.7** |
| M4 | Корзина | `enrich-cart-lines` молча возвращает `[]` при ошибке | **P.8** |
| M5 | Корзина | `resolve-links` без цены и `max_preorder_quantity` | **P.9** |
| M6 | Checkout | 0 контрагентов — нет явного блока, obscure error | **P.10** |
| M7 | Checkout | Subcodes заказа без русских сообщений | **P.11** |
| M8 | Заказы | `delivery_address` смешан с `comment` — путаница в UI и для 1С | **P.12** |
| M9 | Admin | Staff-check только на клиенте | **P.13** |
| M10 | Admin | Поиск в create-user без обработки ошибок | **P.14** |
| M11 | Welcome | Preview кода — прямой вызов API, не BFF | **P.15** |
| M12 | Checkout | Race: `clientId` пустой при быстром submit | **P.10** (вместе) |

### Связь с epic L02 (тоже до 1С)

| L02 | Тема | Шаг L02 | Pre-1C |
|-----|------|---------|--------|
| A1 | Предупреждение перед оформлением | 12.2 | **P.16** |
| B3 | Баннер изменений заказа | 12.4 | **P.17** |
| C1c | Гибрид корзина server+local | 12.5 | **P.18** |
| C2 | Предупреждения остатков в корзине | 12.6 | **P.8**, **P.9** |

---

## Minor — polish (до 6.1, не блокируют старт EPF)

| ID | Проблема | Шаг |
|----|----------|-----|
| m1 | Нет transit в bottom-nav | **P.19** |
| m2 | Checkout: кнопка под bottom-nav на mobile | **P.19** |
| m3 | Success checkout без номера заказа | **P.19** |
| m4 | Idempotency key на всю сессию checkout | **P.19** |
| m5 | Фильтр заказов: пустой результат без текста | **P.19** |
| m6 | Деталь заказа: ошибка без retry | **P.19** |
| m7 | Staff profile: нет ссылки в каталог/админку | **P.19** |
| m8 | Welcome: редирект всегда в `/catalog` | **P.19** |
| m9 | Transit PDP: flash до redirect гостя | **P.19** |
| m10 | Drift OpenAPI `manager_comment` vs backend | **P.2** |

---

## Пользовательские сценарии — чеклист «как ребёнок»

Прогнать вручную на dev **до фазы 6**:

| # | Сценарий | Ожидание | Сейчас |
|---|----------|----------|--------|
| 1 | Гость → корзина | Экран «войдите», понятный текст | OK |
| 2 | Login → 20 мин idle → корзина | Работает или мягкий re-login | **Риск M1/M2** |
| 3 | Каталог → корзина → checkout | Предупреждение «нельзя отменить» | **12.2 / P.16** |
| 4 | Остаток 5, в корзине 10 | Предупреждение в корзине | **P.8, 12.6** |
| 5 | Transit: больше max preorder | Ограничение в UI | **P.4** |
| 6 | Два типа в корзине | Два таба, не смешиваются | OK |
| 7 | Checkout без контрагента | Блок + «свяжитесь с менеджером» | **P.10** |
| 8 | Ошибка STOCK на checkout | Текст по-русски | **P.11** |
| 9 | Первый вход welcome → был в checkout | Вернуть на checkout | **m8** |
| 10 | Заказ rejected | Причина + контакт | **P.2** |
| 11 | Заказ с changes | Баннер + пояснение | **P.17 / 12.4** |
| 12 | Admin 15 мин idle | Панель работает | **P.5** |
| 13 | Менеджер: экспорт JSON | Файл для 1С | **12.8** (после P.1–P.2) |

---

## Skills для аудита (установлено 2026-06-18)

Источник: [addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills) (сканеры: Gen/Socket/Snyk — Low Risk).

| Skill | Назначение |
|-------|------------|
| `web-quality-audit` | Сводный аудит perf/a11y/SEO |
| `best-practices` | Lighthouse best practices |
| `performance` / `core-web-vitals` | LCP, INP, CLS |
| `accessibility` | WCAG 2.2 |
| `seo` | Мета, индексация |

Путь: `.agents/skills/` · lock: `skills-lock.json`  
Уже были: `frontend-design`, `bash-defensive-patterns`.

---

## Gate rule (фаза 6)

```text
Фаза 6.1 НЕ начинается, пока:
  - P.1 – P.15 = [x] в PROGRESS
  - P.16 – P.18 (L02 критичное для UX) = [x]
  - P.21 – P.32 (security) = [x]
  - 👤 P.31 каталог auth model
  - 👤 P.20 sign-off pre-1C
```

См. также [`pre1c_security_audit_2026-06-18.md`](pre1c_security_audit_2026-06-18.md).

---

## SyncWithMaster

При изменении полей заказа для 1С — сначала `status_transition_matrix.md` + OpenAPI, затем этот аудит.
