"""Фасеты каталога на отдельном префиксе — не пересекается с /catalog/{product_id}."""
from __future__ import annotations

from fastapi import APIRouter, Depends, Query, Response

from app.api.dependencies.catalog import get_catalog_service
from app.api.dependencies.catalog_access import require_transit_catalog_access
from app.cache.redis import CACHE_TTL_CATALOG_FACETS_SEC, cached_read
from app.core.cache_headers import CACHE_CATALOG_FILTERS, set_cache_control
from app.schemas.catalog import CatalogFiltersOut
from app.services.catalog_service import CatalogService

router = APIRouter(prefix="/meta/catalog", tags=["Catalog"])


@router.get("/filters", response_model=CatalogFiltersOut)
def catalog_meta_filters(
    response: Response,
    scope: str = Query("in_stock", pattern="^(in_stock|transit)$"),
    svc: CatalogService = Depends(get_catalog_service),
    _transit_auth: None = Depends(require_transit_catalog_access),
) -> CatalogFiltersOut:
    cache_key = f"catalog:facets:{scope}"
    cached = cached_read(
        cache_key,
        CACHE_TTL_CATALOG_FACETS_SEC,
        lambda: svc.get_filters(scope).model_dump(mode="json"),
    )
    set_cache_control(response, CACHE_CATALOG_FILTERS)
    response.headers["X-Cache"] = cached.status
    return CatalogFiltersOut.model_validate(cached.value)
