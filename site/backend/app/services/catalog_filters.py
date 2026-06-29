"""Сбор фасетов фильтров PLP из БД."""
from __future__ import annotations

from sqlalchemy.orm import Session

from app.repositories.catalog import CatalogRepository
from app.schemas.catalog import (
    CatalogFiltersOut,
    CategoryAttributesFacetOut,
    CategoryFacetOut,
)


def build_catalog_filters(scope: str, db: Session) -> CatalogFiltersOut:
    raw = CatalogRepository(db).get_filter_facets(scope=scope)
    attrs = {
        str(cid).lower(): CategoryAttributesFacetOut(**data)
        for cid, data in raw["attributes_by_category"].items()
    }
    return CatalogFiltersOut(
        categories=[
            CategoryFacetOut(
                id=r["id"],
                name=r["name"],
                sort_order=int(r.get("sort_order") or 0),
                product_count=int(r.get("product_count") or 0),
            )
            for r in raw["categories"]
        ],
        colors=raw["colors"],
        countries=raw["countries"],
        attributes_by_category=attrs,
    )
