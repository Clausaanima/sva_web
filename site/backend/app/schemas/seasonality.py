"""Public seasonality posts API schemas."""
from __future__ import annotations

from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

SeasonalitySection = Literal["season", "supply", "trends"]


class SeasonalityFlowerLinkOut(BaseModel):
    label: str
    href: str


class SeasonalityPostOut(BaseModel):
    id: UUID
    title: str
    excerpt: str | None = None
    body: str | None = None
    image_url: str
    section: SeasonalitySection = "season"
    flower_links: list[SeasonalityFlowerLinkOut] = Field(default_factory=list)
    valid_from: datetime | None = None
    valid_to: datetime | None = None
    sort_order: int = Field(ge=0)


class SupplyScheduleDayOut(BaseModel):
    date: date
    tags: list[str] = Field(default_factory=list)


class SeasonalityPostListOut(BaseModel):
    items: list[SeasonalityPostOut] = Field(default_factory=list)
    supply_schedule: list[SupplyScheduleDayOut] = Field(default_factory=list)
