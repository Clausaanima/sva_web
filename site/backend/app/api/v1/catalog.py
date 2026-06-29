from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from app.api.dependencies.auth import require_approved_user
from app.core.cache_headers import CACHE_CATALOG_FILTERS, PRIVATE_NO_STORE, set_cache_control
from app.api.exceptions import ApiException
from app.core.database import get_db
from app.repositories.catalog import CatalogFilters, CatalogRepository
from app.repositories.transit import TransitRepository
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
from app.cache.redis import CACHE_TTL_CATALOG_FACETS_SEC, cached_read
from app.services.catalog_filters import build_catalog_filters

router = APIRouter(prefix="/catalog", tags=["Catalog"])


def _growths_from_row(row: dict) -> list[int]:
    raw = row.get("available_growths")
    if raw is None:
        return []
    return [int(x) for x in raw if x is not None]


def _str_list_from_row(row: dict, key: str) -> list[str]:
    raw = row.get(key)
    if raw is None:
        return []
    return [str(x) for x in raw if x]


def _int_list_from_row(row: dict, key: str) -> list[int]:
    raw = row.get(key)
    if raw is None:
        return []
    return [int(x) for x in raw if x is not None]


def _to_product(row: dict) -> ProductOut:
    return ProductOut(
        id=row["id"],
        link_id=row["link_id"],
        external_id_1c=row["external_id_1c"],
        name=row["name"],
        category_id=row.get("category_id"),
        category_name=row.get("category_name"),
        color_name=row.get("color_name"),
        country=row.get("country"),
        price_rub=float(row["price_rub"]),
        stock_quantity=int(row["stock_quantity"]),
        pack_quantity=int(row.get("pack_quantity") or 25),
        pack_type=row.get("pack_type"),
        in_transit=bool(row.get("in_transit")),
        is_hit=bool(row.get("is_hit")),
        is_new=bool(row.get("is_new")),
        description=row.get("description"),
        available_growths=_growths_from_row(row),
        available_sizes=_str_list_from_row(row, "available_sizes"),
        available_weights=_int_list_from_row(row, "available_weights"),
        image_url=row.get("image_url"),
    )


def _to_variant(row: dict) -> ProductVariantOut:
    return ProductVariantOut(
        link_id=row["link_id"],
        growth_cm=row.get("growth_cm"),
        size=row.get("size"),
        weight_g=row.get("weight_g"),
        price_rub=float(row["price_rub"]),
        stock_quantity=int(row["stock_quantity"]),
        pack_quantity=int(row.get("pack_quantity") or 25),
        pack_type=row.get("pack_type"),
        in_transit=bool(row.get("in_transit")),
        expected_arrival_date=row.get("expected_arrival_date"),
        max_preorder_quantity=(
            int(row["max_preorder_quantity"])
            if row.get("max_preorder_quantity") is not None
            else None
        ),
    )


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
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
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
        limit=limit,
        offset=offset,
    )
    repo = CatalogRepository(db)
    total = repo.count_products(filters)
    rows = repo.list_products(filters)
    set_cache_control(response, PRIVATE_NO_STORE)
    return CatalogListResponse(
        items=[_to_product(r) for r in rows],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/filters", response_model=CatalogFiltersOut)
@router.get("/facets", response_model=CatalogFiltersOut)
def catalog_filters(
    response: Response,
    scope: str = Query("in_stock", pattern="^(in_stock|transit)$"),
    db: Session = Depends(get_db),
) -> CatalogFiltersOut:
    """Категории, гаммы, страны и характеристики — только то, что есть в каталоге для scope."""
    cache_key = f"catalog:facets:{scope}"
    cached = cached_read(
        cache_key,
        CACHE_TTL_CATALOG_FACETS_SEC,
        lambda: build_catalog_filters(scope, db).model_dump(mode="json"),
    )
    set_cache_control(response, CACHE_CATALOG_FILTERS)
    response.headers["X-Cache"] = cached.status
    return CatalogFiltersOut.model_validate(cached.value)


@router.get("/transit", response_model=list[TransitItemOut])
def list_transit(
    _user=Depends(require_approved_user),
    db: Session = Depends(get_db),
) -> list[TransitItemOut]:
    rows = TransitRepository(db).list_available()
    return [
        TransitItemOut(
            link_id=r["link_id"],
            expected_arrival_date=r["expected_arrival_date"],
            supplier_name=r.get("supplier_name"),
            max_preorder_quantity=(
                int(r["max_preorder_quantity"])
                if r.get("max_preorder_quantity") is not None
                else None
            ),
        )
        for r in rows
    ]


@router.post("/resolve-links", response_model=list[ResolvedCartLineOut])
def resolve_cart_links(
    body: ResolveCartLinksIn,
    db: Session = Depends(get_db),
    _user=Depends(require_approved_user),
) -> list[ResolvedCartLineOut]:
    rows = CatalogRepository(db).resolve_cart_links(body.link_ids)
    return [
        ResolvedCartLineOut(
            link_id=r["link_id"],
            product_id=r["product_id"],
            name=r["name"],
            image_url=r.get("image_url"),
            stock_quantity=int(r.get("stock_quantity") or 0),
            in_transit=bool(r.get("in_transit")),
        )
        for r in rows
    ]


@router.get("/{product_id:uuid}/images", response_model=list[ProductImageOut])
def list_product_images(
    product_id: UUID,
    db: Session = Depends(get_db),
) -> list[ProductImageOut]:
    rows = CatalogRepository(db).list_product_images(product_id)
    if not rows:
        row = CatalogRepository(db).get_product(product_id, scope="in_stock")
        if not row:
            row = CatalogRepository(db).get_product(product_id, scope="transit")
        if not row:
            raise ApiException(
                404,
                "NOT_FOUND",
                "Product not found",
                subcode="PRODUCT_NOT_FOUND",
            )
    return [
        ProductImageOut(
            image_path=r["image_path"],
            is_main=bool(r.get("is_main")),
            sort_order=int(r.get("sort_order") or 0),
        )
        for r in rows
    ]


@router.get("/{product_id:uuid}/variants", response_model=list[ProductVariantOut])
def list_product_variants(
    product_id: UUID,
    scope: str = Query("in_stock", pattern="^(in_stock|transit)$"),
    db: Session = Depends(get_db),
) -> list[ProductVariantOut]:
    rows = CatalogRepository(db).list_product_variants(product_id, scope=scope)
    if not rows:
        raise ApiException(
            404,
            "NOT_FOUND",
            "Product not found",
            subcode="PRODUCT_NOT_FOUND",
        )
    return [_to_variant(r) for r in rows]


@router.get("/{product_id:uuid}", response_model=ProductOut)
def get_product(
    product_id: UUID,
    scope: str = Query("in_stock", pattern="^(in_stock|transit)$"),
    db: Session = Depends(get_db),
) -> ProductOut:
    row = CatalogRepository(db).get_product(product_id, scope=scope)
    if not row:
        raise ApiException(
            404,
            "NOT_FOUND",
            "Product not found",
            subcode="PRODUCT_NOT_FOUND",
        )
    return _to_product(row)
