from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.api.dependencies.auth import get_auth_service, require_approved_user
from app.api.dependencies.catalog import get_catalog_service
from app.api.dependencies.catalog_access import (
    assert_transit_catalog_authenticated,
    require_transit_catalog_access,
)
from app.api.exceptions import ApiException
from app.cache.redis import CACHE_TTL_CATALOG_FACETS_SEC, cached_read
from app.core.cache_headers import CACHE_CATALOG_FILTERS, PRIVATE_NO_STORE, set_cache_control
from app.repositories.catalog import CatalogFilters
from app.schemas.catalog import (
    CatalogFiltersOut,
    CatalogListResponse,
    ProductImageOut,
    ProductOut,
    ProductVariantOut,
    ResolveCartLinksIn,
    ResolvedCartLineOut,
    TransitItemOut,
)
from app.services.catalog_service import CatalogError, CatalogService

router = APIRouter(prefix="/catalog", tags=["Catalog"])
_bearer_scheme = HTTPBearer(auto_error=False)


def _map_catalog_error(exc: CatalogError) -> ApiException:
    status = 404 if exc.code == "NOT_FOUND" else 422
    return ApiException(status, exc.code, exc.message, subcode=exc.subcode)


@router.get("", response_model=CatalogListResponse)
def list_catalog(
    response: Response,
    scope: str = Query("in_stock", pattern="^(in_stock|transit)$"),
    category_id: UUID | None = None,
    q: str | None = None,
    color_name: str | None = None,
    country: str | None = None,
    price_min: float | None = Query(None, ge=0),
    price_max: float | None = Query(None, ge=0),
    is_hit: bool | None = None,
    is_new: bool | None = None,
    growth_cm_min: int | None = Query(None, ge=0),
    growth_cm_max: int | None = Query(None, ge=0),
    size: str | None = None,
    weight_g_min: int | None = Query(None, ge=0),
    weight_g_max: int | None = Query(None, ge=0),
    arrival_to: date | None = None,
    sort: str = Query(
        "name_asc",
        pattern="^(name_asc|price_asc|price_desc|stock_desc)$",
    ),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    svc: CatalogService = Depends(get_catalog_service),
    _transit_auth: None = Depends(require_transit_catalog_access),
) -> CatalogListResponse:
    filters = CatalogFilters(
        scope=scope,
        category_id=category_id,
        q=q,
        color_name=color_name,
        country=country,
        price_min=price_min,
        price_max=price_max,
        is_hit=is_hit,
        is_new=is_new,
        growth_cm_min=growth_cm_min,
        growth_cm_max=growth_cm_max,
        size=size,
        weight_g_min=weight_g_min,
        weight_g_max=weight_g_max,
        arrival_to=arrival_to if scope == "transit" else None,
        sort=sort,
        limit=limit,
        offset=offset,
    )
    set_cache_control(response, PRIVATE_NO_STORE)
    return svc.list_products(filters)


@router.get("/filters", response_model=CatalogFiltersOut, deprecated=True, include_in_schema=False)
def catalog_filters(
    response: Response,
    scope: str = Query("in_stock", pattern="^(in_stock|transit)$"),
    svc: CatalogService = Depends(get_catalog_service),
    _transit_auth: None = Depends(require_transit_catalog_access),
) -> CatalogFiltersOut:
    """Категории, гаммы, страны и характеристики — только то, что есть в каталоге для scope."""
    cache_key = f"catalog:facets:{scope}"
    cached = cached_read(
        cache_key,
        CACHE_TTL_CATALOG_FACETS_SEC,
        lambda: svc.get_filters(scope).model_dump(mode="json"),
    )
    set_cache_control(response, CACHE_CATALOG_FILTERS)
    response.headers["X-Cache"] = cached.status
    return CatalogFiltersOut.model_validate(cached.value)


@router.get("/transit", response_model=list[TransitItemOut])
def list_transit(
    _user=Depends(require_approved_user),
    svc: CatalogService = Depends(get_catalog_service),
) -> list[TransitItemOut]:
    return svc.list_transit_items()


@router.post("/resolve-links", response_model=list[ResolvedCartLineOut])
def resolve_cart_links(
    body: ResolveCartLinksIn,
    _user=Depends(require_approved_user),
    svc: CatalogService = Depends(get_catalog_service),
) -> list[ResolvedCartLineOut]:
    return svc.resolve_cart_links(body.link_ids)


@router.get("/{product_id:uuid}/images", response_model=list[ProductImageOut])
def list_product_images(
    product_id: UUID,
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
    auth=Depends(get_auth_service),
    svc: CatalogService = Depends(get_catalog_service),
) -> list[ProductImageOut]:
    try:
        images = svc.list_product_images(product_id, transit_allowed=False)
        if images is None:
            assert_transit_catalog_authenticated(credentials, auth)
            images = svc.list_product_images(product_id, transit_allowed=True)
        return images
    except CatalogError as exc:
        raise _map_catalog_error(exc) from exc


@router.get("/{product_id:uuid}/variants", response_model=list[ProductVariantOut])
def list_product_variants(
    product_id: UUID,
    scope: str = Query("in_stock", pattern="^(in_stock|transit)$"),
    svc: CatalogService = Depends(get_catalog_service),
    _transit_auth: None = Depends(require_transit_catalog_access),
) -> list[ProductVariantOut]:
    try:
        return svc.list_product_variants(product_id, scope)
    except CatalogError as exc:
        raise _map_catalog_error(exc) from exc


@router.get("/{product_id:uuid}", response_model=ProductOut)
def get_product(
    product_id: UUID,
    scope: str = Query("in_stock", pattern="^(in_stock|transit)$"),
    svc: CatalogService = Depends(get_catalog_service),
    _transit_auth: None = Depends(require_transit_catalog_access),
) -> ProductOut:
    try:
        return svc.get_product(product_id, scope)
    except CatalogError as exc:
        raise _map_catalog_error(exc) from exc
