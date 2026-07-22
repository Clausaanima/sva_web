from datetime import date
from uuid import UUID

from pydantic import BaseModel, Field


class ProductOut(BaseModel):
    id: UUID
    link_id: UUID
    external_id_1c: str
    name: str
    category_id: UUID | None = None
    category_name: str | None = None
    color_name: str | None = None
    country: str | None = None
    price_rub: float
    stock_quantity: int = Field(ge=0)
    pack_quantity: int = Field(default=25, ge=1)
    pack_type: str | None = None
    in_transit: bool = False
    earliest_arrival_date: date | None = None
    is_hit: bool = False
    is_new: bool = False
    description: str | None = None
    available_growths: list[int] = Field(default_factory=list)
    available_sizes: list[str] = Field(default_factory=list)
    available_weights: list[int] = Field(default_factory=list)
    image_url: str | None = None
    variant_count: int = Field(default=1, ge=1)
    min_price_rub: float | None = None
    characteristic_name: str | None = None
    growth_cm: int | None = None
    size: str | None = None
    weight_g: int | None = None


class ArrivalWaveOut(BaseModel):
    arrival_date: date
    countries: list[str] = Field(default_factory=list)
    product_count: int = Field(ge=0)


class ProductImageOut(BaseModel):
    image_path: str
    is_main: bool = False
    sort_order: int = 0


class CatalogListResponse(BaseModel):
    items: list[ProductOut]
    total: int = Field(ge=0)
    limit: int = Field(ge=1)
    offset: int = Field(ge=0)


class ResolveCartLinksIn(BaseModel):
    link_ids: list[UUID] = Field(min_length=1, max_length=80)


class ResolvedCartLineOut(BaseModel):
    link_id: UUID
    product_id: UUID
    name: str
    image_url: str | None = None
    stock_quantity: int = Field(ge=0)
    in_transit: bool = False
    price_rub: float = Field(ge=0)
    pack_quantity: int = Field(default=25, ge=1)
    pack_type: str | None = None
    max_preorder_quantity: int | None = Field(default=None, ge=0)
    characteristic_name: str | None = None
    growth_cm: int | None = None
    size: str | None = None
    weight_g: int | None = None


class TransitShipmentOut(BaseModel):
    transit_id: UUID
    expected_arrival_date: date
    available_quantity: int = Field(ge=0)
    price_rub: float | None = None
    max_preorder_quantity: int | None = None


class ProductVariantOut(BaseModel):
    link_id: UUID
    characteristic_name: str | None = None
    growth_cm: int | None = None
    size: str | None = None
    weight_g: int | None = None
    price_rub: float
    stock_quantity: int = Field(ge=0)
    pack_quantity: int = Field(default=25, ge=1)
    pack_type: str | None = None
    in_transit: bool = False
    expected_arrival_date: date | None = None
    max_preorder_quantity: int | None = None
    transit_shipments: list[TransitShipmentOut] = Field(default_factory=list)


class TransitItemOut(BaseModel):
    link_id: UUID
    transit_id: UUID
    expected_arrival_date: date
    available_quantity: int = Field(ge=0)
    max_preorder_quantity: int | None = None


class CategoryFacetOut(BaseModel):
    id: UUID
    name: str
    sort_order: int = 0
    product_count: int = Field(ge=0)


class CategoryAttributesFacetOut(BaseModel):
    growth_cm: list[int] = Field(default_factory=list)
    sizes: list[str] = Field(default_factory=list)
    weights_g: list[int] = Field(default_factory=list)


class CatalogFiltersOut(BaseModel):
    categories: list[CategoryFacetOut] = Field(default_factory=list)
    colors: list[str] = Field(default_factory=list)
    countries: list[str] = Field(default_factory=list)
    attributes_by_category: dict[str, CategoryAttributesFacetOut] = Field(
        default_factory=dict
    )
    arrival_waves: list[ArrivalWaveOut] = Field(default_factory=list)
