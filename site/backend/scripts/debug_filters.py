"""Debug catalog filter facets."""
from __future__ import annotations

import json

import psycopg
from fastapi.testclient import TestClient

from app.main import app
from app.repositories.catalog import CatalogRepository
from scripts.import_catalog_xlsx import _db_url

conn = psycopg.connect(_db_url())
cur = conn.cursor()
cur.execute("SELECT COUNT(*) FROM products WHERE is_active")
print("products active:", cur.fetchone()[0])
cur.execute(
    "SELECT COUNT(*) FROM product_stocks WHERE stock_quantity > 0"
)
print("links with stock>0:", cur.fetchone()[0])
cur.execute(
    """
    SELECT COUNT(DISTINCT p.category_id)
    FROM products p
    JOIN product_characteristic_links pcl ON pcl.product_id = p.id
    JOIN product_stocks st ON st.link_id = pcl.id
    WHERE p.is_active AND st.stock_quantity > 0
    """
)
print("categories with stocked links:", cur.fetchone()[0])
cur.execute(
    "SELECT COUNT(*) FROM characteristics WHERE growth_cm IS NOT NULL"
)
print("chars with growth:", cur.fetchone()[0])
conn.close()

from app.core.database import get_api_session_factory

with get_api_session_factory()() as db:
    f = CatalogRepository(db).get_filter_facets("in_stock")
    print("facets in_stock:")
    print("  categories:", len(f["categories"]))
    print("  colors:", len(f["colors"]), f["colors"][:5])
    print("  countries:", len(f["countries"]))
    print("  attr categories:", len(f["attributes_by_category"]))
    if f["categories"]:
        c0 = f["categories"][0]
        cid = str(c0["id"])
        print("  first category:", c0["name"], cid)
        print("  attrs for first:", f["attributes_by_category"].get(cid))

client = TestClient(app)
r = client.get("/api/v1/catalog/filters", params={"scope": "in_stock"})
print("HTTP", r.status_code)
if r.status_code == 200:
    body = r.json()
    print("API categories:", len(body.get("categories", [])))
    print("API attrs keys sample:", list(body.get("attributes_by_category", {}).keys())[:2])
else:
    print(r.text[:500])
