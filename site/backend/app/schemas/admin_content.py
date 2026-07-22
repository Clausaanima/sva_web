"""Pydantic models for /api/v1/admin/content (Epic E02, phase 13)."""
from __future__ import annotations

from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

SeasonalitySection = Literal["season", "supply", "trends"]


class AdminContentAuditItem(BaseModel):
    action: str
    actor_username: str
    target_label: str
    created_at: datetime


class AdminContentOverview(BaseModel):
    products_total: int = Field(ge=0)
    products_without_photo: int = Field(ge=0)
    products_inactive: int = Field(ge=0)
    faq_inactive_count: int = Field(ge=0)
    recent_audit: list[AdminContentAuditItem] = Field(default_factory=list)


class AdminProductListItem(BaseModel):
    id: UUID
    external_id_1c: str
    name: str
    category_id: UUID | None = None
    category_name: str | None = None
    pack_quantity: int = Field(default=25, ge=1)
    pack_type: str | None = None
    has_photo: bool = False
    photo_count: int = Field(default=0, ge=0)
    is_hit: bool = False
    is_new: bool = False
    is_seasonal: bool = False
    is_active: bool = True
    synced_from_1c: bool = False
    updated_at: datetime | None = None


class AdminProductListResponse(BaseModel):
    items: list[AdminProductListItem]
    total: int = Field(ge=0)
    limit: int = Field(ge=1)
    offset: int = Field(ge=0)


class AdminProductVariantReadOnly(BaseModel):
    link_id: UUID
    growth_cm: int | None = None
    size: str | None = None
    weight_g: int | None = None
    price_rub: float
    stock_quantity: int = Field(ge=0)
    in_transit: bool = False


class AdminProductDetail(AdminProductListItem):
    color_name: str | None = None
    country: str | None = None
    description: str | None = None
    vase_life_days: int | None = Field(default=None, ge=0)
    min_order_quantity: int = Field(default=1, ge=1)
    min_order_unit: str = "шт"
    pack_fields_editable: bool = True
    variants: list[AdminProductVariantReadOnly] = Field(default_factory=list)
    main_image_url: str | None = None


class AdminProductCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    category_id: UUID
    pack_quantity: int = Field(ge=1)
    pack_type: str = "пачка"
    color_name: str | None = Field(default=None, max_length=100)
    country: str | None = Field(default=None, max_length=100)
    description: str | None = Field(default=None, max_length=2000)
    is_hit: bool = False
    is_new: bool = False
    is_seasonal: bool = False


class AdminProductUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    category_id: UUID | None = None
    color_name: str | None = Field(default=None, max_length=100)
    country: str | None = Field(default=None, max_length=100)
    description: str | None = Field(default=None, max_length=2000)
    vase_life_days: int | None = Field(default=None, ge=0)
    pack_quantity: int | None = Field(default=None, ge=1)
    pack_type: str | None = None
    is_hit: bool | None = None
    is_new: bool | None = None
    is_seasonal: bool | None = None
    is_active: bool | None = None


class AdminContentBulkResult(BaseModel):
    updated: int = Field(ge=0)
    requested: int = Field(ge=0)


class AdminProductBulkUpdate(BaseModel):
    product_ids: list[UUID] = Field(min_length=1, max_length=200)
    category_id: UUID | None = None
    is_hit: bool | None = None
    is_new: bool | None = None
    is_seasonal: bool | None = None
    is_active: bool | None = None

    @model_validator(mode="after")
    def require_patch_field(self) -> AdminProductBulkUpdate:
        if all(
            value is None
            for value in (
                self.category_id,
                self.is_hit,
                self.is_new,
                self.is_seasonal,
                self.is_active,
            )
        ):
            raise ValueError("Укажите хотя бы одно поле для изменения")
        return self


class AdminFaqBulkUpdate(BaseModel):
    faq_ids: list[UUID] = Field(min_length=1, max_length=200)
    category: str | None = Field(default=None, min_length=1, max_length=100)
    is_active: bool | None = None

    @model_validator(mode="after")
    def require_patch_field(self) -> AdminFaqBulkUpdate:
        if self.category is None and self.is_active is None:
            raise ValueError("Укажите хотя бы одно поле для изменения")
        return self


class AdminBannerBulkUpdate(BaseModel):
    banner_ids: list[UUID] = Field(min_length=1, max_length=200)
    is_active: bool | None = None

    @model_validator(mode="after")
    def require_patch_field(self) -> AdminBannerBulkUpdate:
        if self.is_active is None:
            raise ValueError("Укажите is_active")
        return self


class AdminProductImage(BaseModel):
    id: UUID
    image_path: str
    is_main: bool = False
    sort_order: int = Field(ge=0)


class AdminProductImageOrderUpdate(BaseModel):
    image_ids: list[UUID] = Field(min_length=1)


class AdminProductImagePatch(BaseModel):
    is_main: bool | None = None


class AdminCategory(BaseModel):
    id: UUID
    external_id_1c: str | None = None
    name: str
    sort_order: int = 0
    is_active: bool = True
    product_count: int = Field(ge=0)


class AdminCategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    sort_order: int | None = Field(default=None, ge=0)
    is_active: bool = True


class AdminCategoryUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    sort_order: int | None = Field(default=None, ge=0)
    is_active: bool | None = None


class AdminFaqItem(BaseModel):
    id: UUID
    category: str
    question: str
    answer: str
    sort_order: int = 0
    is_active: bool = True
    updated_at: datetime | None = None


class AdminFaqCreate(BaseModel):
    category: str = Field(min_length=1, max_length=100)
    question: str = Field(min_length=1, max_length=500)
    answer: str = Field(min_length=1, max_length=4000)
    sort_order: int = Field(default=0, ge=0)
    is_active: bool = True


class AdminFaqUpdate(BaseModel):
    category: str | None = Field(default=None, min_length=1, max_length=100)
    question: str | None = Field(default=None, min_length=1, max_length=500)
    answer: str | None = Field(default=None, min_length=1, max_length=4000)
    sort_order: int | None = Field(default=None, ge=0)
    is_active: bool | None = None


class AdminBanner(BaseModel):
    id: UUID
    title: str
    subtitle: str | None = None
    image_url: str
    link_url: str | None = None
    sort_order: int = 0
    is_active: bool = True
    valid_from: datetime | None = None
    valid_to: datetime | None = None
    updated_at: datetime | None = None


class AdminBannerCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    subtitle: str | None = Field(default=None, max_length=500)
    image_url: str = Field(min_length=1, max_length=500)
    link_url: str | None = Field(default=None, max_length=500)
    sort_order: int | None = Field(default=None, ge=0)
    is_active: bool = True
    valid_from: datetime | None = None
    valid_to: datetime | None = None


class AdminBannerUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    subtitle: str | None = Field(default=None, max_length=500)
    image_url: str | None = Field(default=None, min_length=1, max_length=500)
    link_url: str | None = Field(default=None, max_length=500)
    sort_order: int | None = Field(default=None, ge=0)
    is_active: bool | None = None
    valid_from: datetime | None = None
    valid_to: datetime | None = None


class AdminHomeStockCard(BaseModel):
    id: UUID
    title: str
    price_label: str | None = None
    image_url: str
    link_url: str | None = None
    sort_order: int = 0
    is_active: bool = True
    updated_at: datetime | None = None


class AdminHomeStockCardCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    price_label: str | None = Field(default=None, max_length=120)
    image_url: str = Field(min_length=1, max_length=500)
    link_url: str | None = Field(default=None, max_length=500)
    sort_order: int | None = Field(default=None, ge=0)
    is_active: bool = True


class AdminHomeStockCardUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    price_label: str | None = Field(default=None, max_length=120)
    image_url: str | None = Field(default=None, min_length=1, max_length=500)
    link_url: str | None = Field(default=None, max_length=500)
    sort_order: int | None = Field(default=None, ge=0)
    is_active: bool | None = None


class AdminSeasonalityFlowerLink(BaseModel):
    label: str = Field(min_length=1, max_length=120)
    href: str = Field(min_length=1, max_length=500)


class AdminSeasonalityPost(BaseModel):
    id: UUID
    title: str
    excerpt: str | None = None
    body: str | None = None
    image_url: str
    section: SeasonalitySection = "season"
    flower_links: list[AdminSeasonalityFlowerLink] = Field(default_factory=list)
    sort_order: int = 0
    is_active: bool = True
    valid_from: datetime | None = None
    valid_to: datetime | None = None
    updated_at: datetime | None = None


class AdminSeasonalityPostCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    excerpt: str | None = Field(default=None, max_length=500)
    body: str | None = Field(default=None, max_length=4000)
    image_url: str = Field(min_length=1, max_length=500)
    section: SeasonalitySection = "season"
    flower_links: list[AdminSeasonalityFlowerLink] = Field(default_factory=list)
    sort_order: int | None = Field(default=None, ge=0)
    is_active: bool = True
    valid_from: datetime | None = None
    valid_to: datetime | None = None


class AdminSeasonalityPostUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    excerpt: str | None = Field(default=None, max_length=500)
    body: str | None = Field(default=None, max_length=4000)
    image_url: str | None = Field(default=None, min_length=1, max_length=500)
    section: SeasonalitySection | None = None
    flower_links: list[AdminSeasonalityFlowerLink] | None = None
    sort_order: int | None = Field(default=None, ge=0)
    is_active: bool | None = None
    valid_from: datetime | None = None
    valid_to: datetime | None = None


class AdminSupplyScheduleDay(BaseModel):
    date: date
    tags: list[str] = Field(default_factory=list)


class AdminSupplyScheduleDayUpsert(BaseModel):
    tags: list[str] = Field(default_factory=list, max_length=20)


class Admin1cNomenclatureSample(BaseModel):
    external_id_1c: str
    name: str
    article: str | None = None


class Admin1cNomenclaturePreview(BaseModel):
    sync_type: str
    file_name: str
    products_total: int = Field(ge=0)
    prices_total: int = Field(default=0, ge=0)
    stocks_total: int = Field(default=0, ge=0)
    characteristics_total: int = Field(default=0, ge=0)
    errors: list[str] = Field(default_factory=list)
    sample: list[Admin1cNomenclatureSample] = Field(default_factory=list)


class Admin1cNomenclatureImportResult(BaseModel):
    sync_type: str
    file_name: str
    products_total: int = Field(ge=0)
    inserted: int = Field(ge=0)
    updated: int = Field(ge=0)
    prices_applied: int = Field(default=0, ge=0)
    stocks_applied: int = Field(default=0, ge=0)
    characteristics_applied: int = Field(default=0, ge=0)
    errors: list[str] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


class Admin1cSyncLogItem(BaseModel):
    created_at: datetime
    message: str
    sync_type: str | None = None
    status: str | None = None


class Admin1cSyncStatus(BaseModel):
    recent: list[Admin1cSyncLogItem] = Field(default_factory=list)


class AdminCmsMediaUploadResult(BaseModel):
    image_url: str


class AdminLinkTarget(BaseModel):
    type: Literal["page", "category", "product"]
    label: str
    href: str
    hint: str


class AdminLinkTargetListResponse(BaseModel):
    items: list[AdminLinkTarget] = Field(default_factory=list)
