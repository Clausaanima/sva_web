# 15. Observability minimum v1 (B05)

## SourceOfTruth

- `documentation/04_operations/11_devops_deployment_and_observability.md`
- `site/backend/app/observability/`
- `GET /health`, `GET /metrics`

## AsIs (MVP в коде)

| Компонент | Реализация |
|-----------|------------|
| Correlation ID | `X-Request-ID` на всех ответах (`RequestIdMiddleware`) |
| Health | `GET /health` — status, database, version |
| Metrics | `GET /metrics` — Prometheus text, in-process counters |
| HTTP latency | `HttpMetricsMiddleware` — `sva_http_requests_total`, `sva_http_request_duration_ms_last` |

## Целевые алерты (staging/prod)

| ID | Условие | Severity | Действие |
|----|---------|----------|----------|
| ALT-01 | `health.status != ok` 2 мин | High | Проверить PostgreSQL, рестарт API |
| ALT-02 | Доля 5xx > 2% за 5 мин | High | Логи по `request_id`, rollback при деплое |
| ALT-03 | p95 latency catalog > 2s за 10 мин | Medium | Индексы БД, нагрузка |
| ALT-04 | Рост `sva_http_requests_total{status_class="5xx"}` | High | См. error_code в JSON envelope |

## Runbook (краткий)

1. **Деградация API:** `curl /health` → если `database=error`, проверить PostgreSQL и `DATABASE_URL`.
2. **Ошибки клиентов:** взять `X-Request-ID` из ответа → поиск в логах uvicorn.
3. **Метрики:** `curl http://api:8000/metrics` → сравнить 5xx counter до/после релиза.
4. **После фикса:** повторить `staging_smoke_api.ps1` + один `npm run test:e2e`.

## Подключение Prometheus/Grafana (ToBe)

- Scrape `http://<api-host>:8000/metrics` каждые 15s.
- Dashboard: RPS, 5xx rate, p95 по path `/api/v1/catalog`.
- Sentry — для необработанных 500 (отдельный этап).

## SyncWithMaster

При смене путей API или формата ошибок — обновить нормализацию path в `metrics.py`.
