# Неделя 2 — операционный трек (W2)

## Цель

B04 staging smoke protocol + B05 observability minimum.

| День | Задача | Статус |
|------|--------|--------|
| D1 | B04: `14_staging_smoke_protocol_v1.md` + `staging_smoke_api.ps1` | ✅ |
| D2 | B05: `/metrics` + middleware + `15_observability_minimum_v1.md` | ✅ |
| D3 | Локальный прогон `staging_smoke_api.ps1` | ✅ |
| D4 | Два прогона smoke на staging (👤) | ⬜ |
| D5 | Grafana scrape config (draft) | ⬜ |

## Локальная проверка B04/B05

```powershell
cd C:\webSva\site\backend
.\scripts\staging_smoke_api.ps1
curl http://127.0.0.1:8000/metrics
```

## Следующий этап (W3)

B06 UX recovery, B07 regression REG-001…
