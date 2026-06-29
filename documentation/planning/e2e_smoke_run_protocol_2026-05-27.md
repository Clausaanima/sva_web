# Протокол прогона E2E smoke (SMK-13) — 2026-05-27

## Окружение

| Параметр | Значение |
|----------|----------|
| Frontend | http://127.0.0.1:3000 |
| Backend | http://127.0.0.1:8000 |
| Пользователь | demo |
| Спека | `site/frontend/e2e/smoke-critical-path.spec.ts` |

## Результаты (3 прогона подряд)

| # | Время (с) | Результат |
|---|-----------|-----------|
| 1 | ~25 | **PASS** |
| 2 | ~16 | **PASS** |
| 3 | ~15 | **PASS** |

Исправление в ходе прогонов: `cart-checkout-stock` — `.first()` (две кнопки на странице корзины).

## Команда

```bash
npm run dev:restart
cd site/frontend && npm run test:e2e
```

**Критерий B01:** 3/3 PASS — выполнен.

---

## B02 — preorder transit (2026-06-04)

| Параметр | Значение |
|----------|----------|
| Спека | `site/frontend/e2e/smoke-preorder-transit.spec.ts` |
| Прогон | 1 × PASS (~27 с) вместе с critical-path (2/2 e2e) |

**Критерий B02:** отдельный стабильный e2e — выполнен.
