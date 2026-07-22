#!/bin/bash
# One-time App VPS bootstrap: Docker, nginx, certbot, deploy dir.
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "Run as root: sudo bash deploy/bootstrap-vm.sh"
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive

apt-get update -qq
apt-get install -y -qq ca-certificates curl gnupg nginx certbot python3-certbot-nginx

if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sh
fi

usermod -aG docker ubuntu || true

mkdir -p /opt/sva
chown ubuntu:ubuntu /opt/sva

systemctl enable nginx docker
systemctl start nginx docker

# Healthcheck cron (P3-15): /health каждую минуту, лог в /var/log/sva-health.log.
# Скрипт копируется из /opt/sva/scripts/ при первом деплое.
if [ -f /opt/sva/scripts/healthcheck-cron.sh ]; then
  cp /opt/sva/scripts/healthcheck-cron.sh /usr/local/bin/sva-healthcheck
  chmod +x /usr/local/bin/sva-healthcheck
fi

# Задаём cron если ещё не настроен (для ubuntu)
if ! crontab -u ubuntu -l 2>/dev/null | grep -q sva-healthcheck; then
  (crontab -u ubuntu -l 2>/dev/null; echo "* * * * * ALERT_EMAIL='' /usr/local/bin/sva-healthcheck >> /var/log/sva-health.log 2>&1") | crontab -u ubuntu -
  echo "Cron healthcheck installed."
fi

echo "Bootstrap done. Next: deploy from workstation with scripts/deploy-prod.ps1"
