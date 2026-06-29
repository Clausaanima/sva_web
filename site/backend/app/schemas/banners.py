"""Public home banners API schemas."""
from __future__ import annotations

from uuid import UUID

from pydantic import BaseModel, Field


class HomeBannerOut(BaseModel):
    id: UUID
    title: str
    subtitle: str | None = None
    image_url: str
    link_url: str | None = None
    sort_order: int = Field(ge=0)


class HomeBannerListOut(BaseModel):
    items: list[HomeBannerOut] = Field(default_factory=list)
