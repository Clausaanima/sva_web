# Фаза 5 — Frontend: экраны

**Цель фазы:** MVP-экраны по `01_site_pages_structure.md`, подключённые к API.

**Предусловия:** фаза 4 полностью; backend smoke (фаза 3.8) или согласованный mock.

**Канон UI:** `documentation/06_page_descriptions/01_site_pages_structure.md`  
**Канон визуала:** `documentation/07_style_guide/style-guide.md`  
**HTML-референс каталога:** `documentation/07_style_guide/catalog-page.html`

**Документированная реализация (2026-05-22):** корзина, профиль, FAQ, **гостевой доступ**, auth-flow (`/login`, `/register`, `/forgot-password`, `/auth-required`), состояния UI и maintenance — см. `08_implemented_mvp_features.md`, UX `05_`…`07_`, **`10_auth_and_guest_access_ux.md`**, **`11_feedback_loading_error_maintenance_ux.md`**.

---

## 5.0 Главная

**Ссылка на спеку:** `01_site_pages_structure.md` §7.1, `09_home_page_ux.md`

**Действия:**
1. Route `/` — `HomeView` в `AppShell`.
2. Hero, категории (API или заглушка), преимущества, новинки/хиты (при входе), FAQ-превью, footer.

**Проверки:**
- [ ] Гость видит hero и FAQ; промо — CTA входа
- [ ] После входа — категории из БД и подборки `is_new` / `is_hit`
- [ ] Нет hydration warning (сессия через `useClientSession`)

**Дальше:** → **5.1**

---

## 5.1 Login и auth-flow

**Документы:** `10_auth_and_guest_access_ux.md`; OpenAPI `auth`, `/meta/company/managers`; `09_security_standards.md`

**Действия:**
1. `(auth)/login`: username/password, `AuthPageLinks` (forgot, register).
2. `(auth)/register`: iframe `NEXT_PUBLIC_YANDEX_REGISTRATION_FORM_URL` (alias `NEXT_PUBLIC_YANDEX_FORM_URL`).
3. `(shop)/anketa`: iframe опроса `NEXT_PUBLIC_YANDEX_QUALITY_SURVEY_FORM_URL`; дубль во вкладке кабинета «Опрос».
4. `(auth)/forgot-password`: текст + публичный список менеджеров.
5. `(auth)/auth-required`: gate по `reason`, mobile full-width CTA.
6. `lib/auth/access.ts` + middleware: гостевой каталог, закрытые разделы.
7. Сохранение токена; redirect `?from=`; 401 → auth-required.

**Проверки:**
- [ ] Неapproved user видит сообщение без утечки деталей безопасности
- [ ] `data-testid` на submit (Playwright)
- [ ] Keyboard: Enter submit, focus order логичен
- [ ] Guest: `/catalog` без login; `/cart` → gate
- [ ] **Phone:** register iframe 70vh; forgot `tel:`; auth-required кнопки на всю ширину

**Дальше:** → **5.2**

---

## 5.2 Каталог: сетка

**Ссылка на спеку:** `01_site_pages_structure.md` §2.3, §2.3.0

**Действия:**
1. Route `(shop)/catalog/page.tsx`.
2. Загрузка списка через React Query (`staleTime` 10 min).
3. Карточка: фото → теги → название → packing → цена → «Добавить» / «Подробнее».
4. Сетка: CSS grid, без фиксированного числа колонок; `aspect-ratio` на фото.
5. Пустое состояние и skeleton loading.

**Проверки:**
- [ ] Нет horizontal scroll в области карточек
- [ ] Карточки адаптируются к ширине ~70% desktop
- [ ] Цена в формате `₽ / шт`
- [ ] Кнопка «Добавить» вызывает API cart

**Дальше:** → **5.3**

---

## 5.3 Каталог: фильтры

**Ссылка на спеку:** §2.1, §2.2, §2.2.3

**Действия:**
1. Desktop: левая колонка ~30%, `sticky`, внутренний scroll только у панели при переполнении.
2. Фильтры: категории, swatch цветов (`aria-label`), цена от/до, страна, теги, динамическая характеристика.
3. Mobile: кнопка «Фильтры» → bottom-sheet/fullscreen.
4. Синхронизация фильтров с query string (shareable URL).
5. Swatch: контур на светлых цветах, явный active.

**Проверки:**
- [ ] Desktop: нет двойного nested scroll у страницы и колонок
- [ ] Swatch доступны с клавиатуры
- [ ] Заглушки категорий/цветов из спеки, если БД пуста
- [ ] Применение фильтра обновляет grid без полной перезагрузки страницы

**👤 Проверка владельцем (после 5.3):** каталог + фильтры — [`owner-verification-gates.md`](../owner-verification-gates.md#-5253--каталог-и-фильтры). Закрываются вместе шаги **5.2** и **5.3**.

**Дальше:** → **5.4**

---

## 5.4 Карточка товара

**Ссылка на спеку:** §3 (product detail) в `01_site_pages_structure.md`

**Действия:**
1. Route `(shop)/catalog/[id]/page.tsx`.
2. Галерея, характеристики, остаток, цена, добавление в корзину с количеством.
3. Breadcrumb или «Назад в каталог».

**Проверки:**
- [ ] 404 для несуществующего id
- [ ] Остаток 0 — CTA disabled с пояснением
- [ ] Фото из `site/resources/images/` или API URL через `next/image`

**Дальше:** → **5.5**

---

## 5.5 Корзина

**Ссылка на спеку:** §4 cart

**Действия:**
1. Route `(shop)/cart/page.tsx`.
2. Список позиций, +/- количество, удаление, итог.
3. Zustand или server state — зафиксируйте один source of truth с API.
4. CTA «Оформить заказ».

**Проверки:**
- [ ] Пересчёт суммы при изменении qty
- [ ] Пустая корзина — CTA в каталог
- [ ] Цены соответствуют снимку в API

**Дальше:** → **5.6**

---

## 5.6 Checkout

**Ссылка на спеку:** §5 checkout; MoSCoW Must: слот доставки, контрагент

**Действия:**
1. Route `(shop)/checkout/page.tsx`.
2. Выбор контрагента (физ / ИП-ЮЛ) если несколько.
3. Поля доставки; **обязательно** дата + `first_half` / `second_half`.
4. Комментарий; submit → `sent_to_manager`.
5. После submit — блок ссылок мессенджеров менеджера (`manager_contact`).

**Проверки:**
- [ ] Submit без слота → validation error на русском
- [ ] Успех → страница/баннер с контактами менеджера
- [ ] Idempotency key на повторный submit (если API поддерживает)

**👤 Проверка владельцем:** [`owner-verification-gates.md`](../owner-verification-gates.md#-56--checkout)

**Дальше:** → **5.7**

---

## 5.7 История заказов

**Ссылка на спеку:** §6 orders list

**Действия:**
1. Route `(account)/orders/page.tsx`.
2. Таблица/список: номер, дата, статус, сумма.
3. Фильтр по статусу (опционально MVP+).

**Проверки:**
- [ ] Статусы на русском, согласованы с матрицей
- [ ] Пагинация при >20 заказов

**Дальше:** → **5.8**

---

## 5.8 Детали заказа

**Ссылка на спеку:** `06_profile_and_orders_ux.md` (раскрытие в списке)

**Действия:**
1. В `/orders` (и вкладке профиля): «Показать состав» → `GET /orders/{id}` (`useOrderDetail`).
2. Timeline `order_status_history` (по мере готовности API).
3. Блок изменений из 1С: `changes[]`, `manager_comment`.

**Проверки:**
- [ ] Отменённая позиция визуально отличима
- [ ] Изменение цены/количества показано явно
- [ ] **Mobile:** раскрытие не ломает scroll списка; состав читаем в одной колонке

**Дальше:** → **5.9**

---

## 5.9 Профиль

**Ссылка на спеку:** `06_profile_and_orders_ux.md`, `07_faq_help_ux.md`

**Действия:**
1. Route `(account)/profile/page.tsx` с вкладками: сводка (default), данные, контрагенты, заказы, FAQ, менеджер, безопасность.
2. `GET/PATCH /api/v1/me`, `GET /me/stats`, `PATCH /clients/{id}/default`, `GET /me/manager`.
3. FAQ: `FaqView` embedded + страница `/faq`, пункт «Помощь» в `navigation.ts`.

**Проверки:**
- [ ] Нельзя редактировать реквизиты контрагента (только 1С)
- [ ] Logout работает
- [ ] Сводка и default client в checkout
- [ ] FAQ без hydration mismatch (`useClientSession`)

**Дальше:** → **5.10**

---

## 5.10 Transit

**Ссылка на спеку:** §9 transit / цветы в пути

**Действия:**
1. Route `(shop)/transit` или раздел каталога.
2. Preorder CTA → checkout с флагом preorder.

**Проверки:**
- [ ] Товары transit отделены визуально
- [ ] Preorder проходит end-to-end smoke

**Готово когда:** buyer journey catalog → cart → checkout → orders работает на staging.

**Дальше:** → **5.11** (юридический пакет) → **5.12** → **5.13**, затем [Фаза 6](phase-06-epf-1c.md) / [Фаза 7](phase-07-testing.md)

---

## 5.11 Юридические тексты (юрист + владелец) 👤

**Документы:** `documentation/01_business/04_legal_compliance_checklist_rf.md`; раздел 10 чек-листа (артефакты в `documentation/01_business/legal/`)

**Предусловия:** понятны реальные интеграции (Яндекс.Формы, хостинг, 1С, cookie/JWT, аналитика или её отсутствие).

**Действия (вне кода — сначала):**
1. Юрист SVA заполняет чек-лист §2–§8; фиксирует: оператор ПДн, нужно ли уведомление РКН, локализация БД в РФ.
2. Подготовить и утвердить тексты (markdown в репо, версия с датой):
   - `documentation/01_business/legal/privacy_policy.md` — политика обработки ПДн
   - `documentation/01_business/legal/cookie_policy.md` — cookie и идентификаторы
   - `documentation/01_business/legal/terms_of_use.md` — пользовательское соглашение платформы
   - `documentation/01_business/legal/b2b_offer.md` — условия B2B / публичная оферта или отсылка к договору поставки
   - `documentation/01_business/legal/company_requisites.md` — реквизиты для страницы сайта
3. В конструкторе **Яндекс.Форм** (регистрация + опрос): отдельные согласия на ПДн, без предустановленных галочек, ссылка на политику; минимизация полей.
4. Внутренний регламент утечек ПДн (24 ч / 72 ч в РКН) — вне репозитория или в `documentation/04_operations/` по решению юриста.

**Проверки:**
- [ ] Все пункты «Высокий» из §9 чек-листа имеют статус «готово» или «риск принят» с подписью владельца
- [ ] Тексты согласованы с фактической обработкой (кабинет, заказы, формы, мессенджеры)
- [ ] Реквизиты на сайте совпадают с учётными документами компании

**Дальше:** → **5.12** (публикация на сайте). Без 👤 на 5.11 не начинать вёрстку legal-страниц.

---

## 5.12 Legal-страницы и футер

**Документы:** `04_legal_compliance_checklist_rf.md` §8; `01_site_pages_structure.md` (футер)

**Предусловия:** шаг **5.11** закрыт владельцем 👤.

**Действия:**
1. Route group `(legal)/` или `(shop)/` — публичные страницы без авторизации:
   - `/privacy` — политика ПДн
   - `/cookie` — политика cookie
   - `/terms` — пользовательское соглашение
   - `/offer` — условия B2B (или `/oferta`)
   - `/rekvizity` — реквизиты оператора
2. Компонент `LegalDocumentPage`: заголовок, дата версии, markdown/HTML из утверждённых файлов (или MDX).
3. `lib/legal/access.ts` — добавить префиксы в `GUEST_PUBLIC_PATH_PREFIXES` и `middleware` (как `/faq`).
4. Футер (`home-footer`, при необходимости общий `site-footer`): ссылки на все legal-страницы + контакты.
5. Страница регистрации `/register`: под iframe — текст «Нажимая отправить в форме, вы соглашаетесь с …» со ссылкой на `/privacy`.
6. `data-testid`: `legal-privacy`, `legal-footer-links`, `footer-rekvizity`.

**Проверки:**
- [ ] Все legal-URL открываются гостю без login
- [ ] Ссылки из футера на главной, каталоге, FAQ, login
- [ ] Mobile: футер читаем, без горизонтального скролла
- [ ] `npm run build` без ошибок
- [ ] Нет англоязычных заголовков в UI legal-раздела

**Дальше:** → **5.13**

---

## 5.13 Cookie-баннер и хранение согласия

**Документы:** `04_legal_compliance_checklist_rf.md` §3.5; `cookie_policy.md`

**Предусловия:** **5.12** опубликован; политика cookie утверждена.

**Действия:**
1. `components/legal/cookie-consent-banner.tsx` — баннер при первом визите:
   - текст + ссылка на `/cookie`;
   - кнопка **«Принять»** (активное действие, не автопринятие при скролле);
   - опционально **«Только необходимые»** / «Настройки» — если в политике есть аналитика.
2. `lib/legal/cookie-consent.ts` — запись выбора в `localStorage` (ключ `sva_cookie_consent_v1`).
3. Подключить баннер в корневом `layout.tsx` (или `AppShell`), не показывать на `/maintenance`.
4. Если позже подключается Яндекс.Метрика — инициализировать **только** после согласия на аналитические cookie.
5. В политике и баннере перечислить: сессия/JWT (технические), localStorage корзины, cookie consent.

**Проверки:**
- [ ] Новый пользователь видит баннер один раз; после «Принять» не повторяется
- [ ] Сброс localStorage — баннер снова
- [ ] Ссылка на `/cookie` работает
- [ ] `data-testid="cookie-consent-banner"`, `cookie-consent-accept`
- [ ] **Phone:** баннер не перекрывает bottom-nav (отступ или compact layout)

**Готово когда:** legal-страницы + cookie-баннер на staging; чек-лист §8 «Документы на сайте» и §3.5 отмечены готовыми.

**Дальше:** → **5.14** (Epic E01) или [Фаза 7](phase-07-testing.md)

---

## 5.14 Epic E01 — Welcome + Admin

**Документы:** [`documentation/planning/epic_e01_b2b_access_admin_and_first_login.md`](../../documentation/planning/epic_e01_b2b_access_admin_and_first_login.md); `12_invite_first_login_ux.md`, `13_admin_panel_b2b_access_ux.md`, `18_admin_panel_manager_guide_v1.md`

**Фазы эпика:** E4, E6, E7, E8 (после backend **3.9** E1–E5).

> **Зависимость L02 (2026-06-18):** приёмка на **реальных** контрагентах — после [`12.11`](../phases/phase-12-business-logic.md#1211-gate-контрагенты-только-из-1с-d1d) (sync 1С). На dev/staging допустимы seed-контрагенты.

**Действия:**
1. `/welcome` — 2 шага (код → пароль); prefill `?code=`.
2. `/login` — кнопка «Первый вход».
3. `/admin` — layout staff, список/карточка/создание user, привязка контрагентов.
4. Генератор сообщений: шаблоны, копирование, `/admin/help`.
5. Сброс пароля (UI → admin API).
6. Playwright: welcome happy path; `data-testid` на ключевых кнопках.

**Проверки:**
- [ ] Epic E01 §DoD полностью
- [ ] 👤 менеджер прошёл сценарий на staging (guide 18)

**Готово когда:** B11 в backlog закрыт.

**Дальше:** → [Фаза 7](phase-07-testing.md) или staging UAT
