from uuid import UUID

from pydantic import BaseModel, Field


class FaqItemOut(BaseModel):
    id: UUID
    question: str
    answer: str


class FaqCategoryOut(BaseModel):
    id: str
    title: str
    items: list[FaqItemOut] = Field(default_factory=list)


class FaqListOut(BaseModel):
    categories: list[FaqCategoryOut] = Field(default_factory=list)
