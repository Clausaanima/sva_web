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

echo "Running migrations..."
alembic upgrade head

echo "Seeding staging data (idempotent)..."
python scripts/seed_ci_minimal.py

echo "Starting API..."
exec uvicorn app.main:app --host 0.0.0.0 --port 8000
