#!/bin/sh
set -e

cd /sva/site/backend

echo "Waiting for PostgreSQL..."
until python -c "
import os, sys
import psycopg
url = os.environ['DATABASE_URL'].replace('postgresql+psycopg://', 'postgresql://', 1)
psycopg.connect(url, connect_timeout=3).close()
" 2>/dev/null; do
  sleep 2
done

if [ "${SVA_SKIP_MIGRATIONS:-0}" != "1" ]; then
  echo "Running migrations..."
  alembic upgrade head
else
  echo "Skipping migrations (SVA_SKIP_MIGRATIONS=1)."
fi

if [ "${SVA_RUN_SEED:-0}" = "1" ]; then
  echo "Seeding staging data (idempotent)..."
  python scripts/seed_ci_minimal.py
fi

echo "Starting API..."
exec gunicorn app.main:app \
  --worker-class uvicorn.workers.UvicornWorker \
  --workers "${WEB_CONCURRENCY:-3}" \
  --bind 0.0.0.0:8000 \
  --timeout "${GUNICORN_TIMEOUT:-60}" \
  --graceful-timeout 30 \
  --keep-alive 5 \
  --access-logfile - --error-logfile -
