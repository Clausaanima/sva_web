"""Фасеты каталога на отдельном префиксе — не пересекается с /catalog/{product_id}."""
from __future__ import annotations

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from app.cache.redis import CACHE_TTL_CATALOG_FACETS_SEC, cached_read
from app.core.cache_headers import CACHE_CATALOG_FILTERS, set_cache_control
from app.core.database import get_db
from app.schemas.catalog import CatalogFiltersOut
from app.services.catalog_filters import build_catalog_filters

router = APIRouter(prefix="/meta/catalog", tags=["Catalog"])


@router.get("/filters", response_model=CatalogFiltersOut)
def catalog_meta_filters(
    response: Response,
    scope: str = Query("in_stock", pattern="^(in_stock|transit)$"),
    db: Session = Depends(get_db),
) -> CatalogFiltersOut:
    cache_key = f"catalog:facets:{scope}"
    cached = cached_read(
        cache_key,
        CACHE_TTL_CATALOG_FACETS_SEC,
        lambda: build_catalog_filters(scope, db).model_dump(mode="json"),
    )
    set_cache_control(response, CACHE_CATALOG_FILTERS)
    response.headers["X-Cache"] = cached.status
    return CatalogFiltersOut.model_validate(cached.value)
