from datetime import datetime

from pydantic import BaseModel, Field


class TopPurchaseLineOut(BaseModel):
    product_name: str
    variant_label: str | None = None
    total_quantity: int
    total_rub: float
    order_count: int


class PurchaseStatsOut(BaseModel):
    total_amount_rub: float = 0
    order_count: int = 0
    total_packs: int = 0
    average_order_rub: float = 0
    orders_last_90_days: int = 0
    last_order_at: datetime | None = None
    top_products: list[TopPurchaseLineOut] = Field(default_factory=list)
