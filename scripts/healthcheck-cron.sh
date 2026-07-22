#!/usr/bin/env bash
# SVA Web — cron-мониторинг /health (P3-15, INF-10).
#
# Проверяет /health каждую минуту через cron.
# Если сайт недоступен — шлёт письмо через sendmail (встроен в большинство серверов).
#
# Установка (один раз на сервере):
#   sudo cp /opt/sva/scripts/healthcheck-cron.sh /usr/local/bin/sva-healthcheck
#   sudo chmod +x /usr/local/bin/sva-healthcheck
#   (crontab -l 2>/dev/null; echo "* * * * * /usr/local/bin/sva-healthcheck >> /var/log/sva-health.log 2>&1") | crontab -
#
# Настройка:
#   ALERT_EMAIL — адрес для уведомлений (пусто = только лог)
#   HEALTH_URL  — URL эндпоинта health
#   FAIL_FILE   — файл-флаг: создаётся при первом сбое, удаляется при восстановлении
#                 (нужен чтобы слать алерт один раз, а не каждую минуту)

set -euo pipefail

HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:8000/health}"
ALERT_EMAIL="${ALERT_EMAIL:-}"
FAIL_FILE="${FAIL_FILE:-/tmp/sva-health-fail}"
TIMEOUT=10

ts() { date '+%Y-%m-%dT%H:%M:%S'; }

http_code=$(curl -sf -o /dev/null -w "%{http_code}" --max-time "$TIMEOUT" "$HEALTH_URL" 2>/dev/null || echo "000")
body=$(curl -sf --max-time "$TIMEOUT" "$HEALTH_URL" 2>/dev/null || echo "")

if [[ "$http_code" == "200" ]]; then
    db_status=$(echo "$body" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('database','?'))" 2>/dev/null || echo "?")
    if [[ "$db_status" != "ok" ]]; then
        # 200 но база деградирована
        echo "$(ts) DEGRADED db=${db_status}"
        if [[ ! -f "$FAIL_FILE" ]]; then
            touch "$FAIL_FILE"
            if [[ -n "$ALERT_EMAIL" ]]; then
                echo -e "Subject: [SVA] База данных деградирована\n\n$(ts): /health вернул db=${db_status}\n${body}" \
                    | sendmail "$ALERT_EMAIL" 2>/dev/null || true
            fi
        fi
    else
        echo "$(ts) OK db=ok http=${http_code}"
        if [[ -f "$FAIL_FILE" ]]; then
            rm -f "$FAIL_FILE"
            if [[ -n "$ALERT_EMAIL" ]]; then
                echo -e "Subject: [SVA] Восстановлено\n\n$(ts): сайт снова доступен, db=ok" \
                    | sendmail "$ALERT_EMAIL" 2>/dev/null || true
            fi
        fi
    fi
else
    echo "$(ts) DOWN http=${http_code}"
    if [[ ! -f "$FAIL_FILE" ]]; then
        touch "$FAIL_FILE"
        if [[ -n "$ALERT_EMAIL" ]]; then
            echo -e "Subject: [SVA] Сайт недоступен\n\n$(ts): GET ${HEALTH_URL} вернул HTTP ${http_code}" \
                | sendmail "$ALERT_EMAIL" 2>/dev/null || true
        fi
    fi
fi
