# Корзина и оформление — UX

**Маршруты:** `/cart` (редирект), `/cart/in-stock`, `/cart/transit`, `/checkout?scope=in_stock|transit`

**Доступ:** только Auth. Guest при переходе на `/cart` или `/checkout` → `/auth-required` (`reason=cart` / `checkout`). См. `10_auth_and_guest_access_ux.md`.

## Принцип (обязательно)

| Правило | Пояснение |
|---------|-----------|
| Одна корзина в браузере | Можно добавить и склад, и «в пути» |
| **Два типа оформления** | Склад и предзаказ **никогда** в одном `POST /api/v1/orders` |
| Два заказа в 1С | `order_type=regular` и `order_type=preorder` — отдельные документы |

См. `documentation/03_integration/status_transition_matrix.md` (ветки regular / preorder).

## Корзина

### Подстраницы (вкладки)

| URL | Содержимое |
|-----|------------|
| `/cart/in-stock` | Строки без `isPreorder` (добавлены с `/catalog`) |
| `/cart/transit` | Строки с `isPreorder: true` (добавлены с `/transit`) |
| `/cart` | Пустая корзина или редирект на вкладку с позициями |

Переключатель **«В наличии» / «В пути»** с бейджами количества; оформление только с активной вкладки.

### Оформление

| Вкладка | Кнопка | Checkout |
|---------|--------|----------|
| В наличии | «Оформить заказ» | `/checkout?scope=in_stock` |
| В пути | «Оформить предзаказ» | `/checkout?scope=transit` |

Склад и предзаказ — **два отдельных заказа** в 1С (нельзя смешать в одном `POST /orders`).

После успешного checkout удаляются только строки **оформленной** секции; второй тип остаётся в корзине.

## Checkout `/checkout`

| `scope` | Позиции | API |
|---------|---------|-----|
| `in_stock` | Только склад | `order_type=regular`, статус `sent_to_manager` |
| `transit` | Только предзаказ | `order_type=preorder`, статус `preorder` |

- Без `scope` при смешанной корзине — редирект на `/cart`.
- Смешанный состав в одном запросе — **422** `MIXED_ORDER_TYPES_NOT_ALLOWED` (защита на backend).

## Чеклист приёмки

- [ ] Две вкладки `/cart/in-stock` и `/cart/transit` при смешанном составе
- [ ] Оформление с каждой вкладки отдельно
- [ ] После оформления склада позиции «в пути» остаются в корзине (и наоборот)
- [ ] Checkout с `scope=transit` не показывает складские строки
- [ ] Нельзя отправить один заказ со складом и предзаказом (API)

## Реализация (код)

| Слой | Путь |
|------|------|
| Редирект `/cart` | `app/(shop)/cart/page.tsx` |
| Вкладки | `…/cart/in-stock/page.tsx`, `…/cart/transit/page.tsx` |
| UI | `components/features/cart/cart-view.tsx` |
| Checkout | `app/(shop)/checkout/page.tsx`, `scope` query |
| Store | `stores/cart-store.ts` |

См. также `08_implemented_mvp_features.md`.
