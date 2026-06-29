# Catalog query baseline (phase 11.11)

**Дата:** 2026-06-10  
**Окружение:** локальная PostgreSQL, seed CI minimal (`scripts/seed_ci_minimal.py`)  
**Миграция:** `20260610_0011_catalog_perf_indexes`  
**Скрипт:** `site/backend/scripts/catalog_explain_baseline.py`

## Индексы

| Индекс | Назначение |
|--------|------------|
| `idx_products_name_trgm` | GIN + `pg_trgm` на `products.name` (поиск по имени) |
| `idx_product_stocks_link_updated` | `(link_id, updated_at DESC)` — LATERAL «последний остаток» |
| `idx_product_prices_link_updated` | `(link_id, updated_at DESC)` — LATERAL «последняя цена» |

## EXPLAIN (ANALYZE) — execution time (ms)

На малом датасете seed CI время выполнения ≈ p95; на staging/production переснять после нагрузочного прогона.

| Hot path | До индексов | После индексов | Δ |
|----------|-------------|----------------|---|
| `list_catalog_in_stock` | 3.39 | 1.22 | −64% |
| `catalog_search_rose` | 1.04 | 1.32 | ~0 (мало строк) |
| `facets_categories` | 21.03 | 3.57 | −83% |

## Проверки

- **Seq Scan на `list_catalog`:** нет при `scope=in_stock`, limit 50 (CI seed).
- **Использование `idx_product_stocks_link_updated`:** подтверждено в плане LATERAL subquery.
- **pytest:** `app/tests/test_catalog_indexes.py` (интеграция).

## Materialized view facet counts

Не требуется: `facets_categories` после индексов **3.57 ms** (< порога 100 ms из плана 11.11).

## Повторный замер

```bash
cd site/backend
alembic upgrade head
python scripts/catalog_explain_baseline.py
```
