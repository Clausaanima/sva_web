"""Public seasonality posts API schemas."""
from __future__ import annotations

from uuid import UUID

from pydantic import BaseModel, Field


class SeasonalityFlowerLinkOut(BaseModel):
    label: str
    href: str


class SeasonalityPostOut(BaseModel):
    id: UUID
    title: str
    excerpt: str | None = None
    body: str | None = None
    image_url: str
    flower_links: list[SeasonalityFlowerLinkOut] = Field(default_factory=list)
    sort_order: int = Field(ge=0)


class SeasonalityPostListOut(BaseModel):
    items: list[SeasonalityPostOut] = Field(default_factory=list)
