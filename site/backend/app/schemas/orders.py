from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field


class OrderItemIn(BaseModel):
    link_id: UUID
    quantity: int = Field(gt=0)
    price_rub: float = Field(ge=0)
    is_preorder: bool = False


DeliveryType = Literal["standard", "express"]
DeliverySlot = Literal["first_half", "second_half"]


class CreateOrderRequest(BaseModel):
    client_id: UUID
    delivery_date: date
    delivery_type: DeliveryType = "standard"
    delivery_slot: DeliverySlot | None = None
    delivery_address: str = Field(min_length=3, max_length=500)
    comment: str | None = None
    items: list[OrderItemIn] = Field(min_length=1)


class OrderLineOut(BaseModel):
    link_id: UUID
    product_name: str
    variant_label: str | None = None
    quantity: int
    price_rub: float
    line_total_rub: float
    is_preorder: bool = False


class OrderStatusHistoryEntry(BaseModel):
    status: str
    old_status: str | None = None
    comment: str | None = None
    created_at: datetime | None = None


class OrderChangeItemOut(BaseModel):
    type: str
    item_name: str | None = None
    old_value: str | None = None
    new_value: str | None = None
    reason: str | None = None


class ManagerContactOut(BaseModel):
    order_id: UUID | None = None
    manager_name: str
    telegram_url: str | None = None
    whatsapp_url: str | None = None
    phone: str | None = None


class OrderOut(BaseModel):
    id: UUID
    external_id_1c: str | None = None
    external_number_1c: str | None = None
    status: str
    order_type: str
    final_amount_rub: float
    delivery_date: date | None = None
    delivery_type: DeliveryType = "standard"
    delivery_slot: str | None = None
    created_at: datetime | None = None
    client_id: UUID | None = None
    client_name: str | None = None
    items: list[OrderLineOut] = Field(default_factory=list)
    manager_contact: ManagerContactOut | None = None
    comment: str | None = None
    status_history: list[OrderStatusHistoryEntry] = Field(default_factory=list)
    changes: list[OrderChangeItemOut] = Field(default_factory=list)


class OrderStatusUpdateRequest(BaseModel):
    status: str
    comment: str | None = None
