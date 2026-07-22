#!/bin/bash
set -e
cd /opt/sva
curl -sf http://127.0.0.1:8000/health
echo ""
sudo docker compose -f docker-compose.prod.yml --env-file .env.prod exec -T api python <<'PY'
from sqlalchemy import create_engine, text
from app.core.config import get_settings

engine = create_engine(get_settings().database_url)
with engine.connect() as c:
    blondie = c.execute(text("""
        SELECT COUNT(*) FROM product_transit pt
        JOIN product_characteristic_links pcl ON pcl.id = pt.link_id
        JOIN products p ON p.id = pcl.product_id
        WHERE p.name ILIKE '%Kv Pasta Blondie%'
          AND pt.is_available_for_preorder = true
    """)).scalar()
    all_active = c.execute(text(
        "SELECT COUNT(*) FROM product_transit WHERE is_available_for_preorder = true"
    )).scalar()
    print(f"blondie_active={blondie}")
    print(f"all_active_transit={all_active}")
PY
