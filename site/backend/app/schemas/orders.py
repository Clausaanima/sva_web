from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field


class OrderItemIn(BaseModel):
    link_id: UUID
    quantity: int = Field(gt=0)
    price_rub: Decimal = Field(ge=0)
    is_preorder: bool = False
    transit_id: UUID | None = None


DeliveryType = Literal["standard", "express"]
DeliverySlot = Literal["first_half", "second_half"]


class CreateOrderRequest(BaseModel):
    client_id: UUID
    delivery_date: date
    delivery_type: DeliveryType = "standard"
    delivery_slot: DeliverySlot | None = None
    delivery_address: str = Field(min_length=3, max_length=500)
    comment: str | None = Field(default=None, max_length=2000)
    items: list[OrderItemIn] = Field(min_length=1)


class OrderLineOut(BaseModel):
    link_id: UUID
    product_name: str
    variant_label: str | None = None
    quantity: int
    price_rub: Decimal
    line_total_rub: Decimal
    is_preorder: bool = False
    is_canceled: bool = False


class OrderSyncLineOut(BaseModel):
    link_id: UUID | None = None
    product_name: str
    quantity: int
    price_rub: Decimal
    line_total_rub: Decimal
    is_preorder: bool = False
    is_canceled: bool = False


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
    final_amount_rub: Decimal
    delivery_date: date | None = None
    delivery_type: DeliveryType = "standard"
    delivery_slot: str | None = None
    created_at: datetime | None = None
    client_id: UUID | None = None
    client_name: str | None = None
    items: list[OrderLineOut] = Field(default_factory=list)
    items_snapshot: list[OrderSyncLineOut] = Field(default_factory=list)
    manager_contact: ManagerContactOut | None = None
    delivery_address: str | None = None
    comment: str | None = None
    manager_comment: str | None = None
    status_history: list[OrderStatusHistoryEntry] = Field(default_factory=list)
    changes: list[OrderChangeItemOut] = Field(default_factory=list)
    has_changes: bool = False


class OrderStatusUpdateRequest(BaseModel):
    status: str
    comment: str | None = None


class OrderSyncResponseIn(BaseModel):
    order_id: UUID
    request_id: UUID | None = None
    external_id_1c: str | None = None
    external_number_1c: str | None = None
    status: str
    error: str | None = None
    manager_comment: str | None = None
    final_amount_rub: Decimal | None = None
    items: list[OrderSyncLineOut] = Field(default_factory=list)
    changes: list[OrderChangeItemOut] = Field(default_factory=list)


class SyncErrorItem(BaseModel):
    code: str | None = None
    entity: str | None = None
    entity_id: str | None = None
    message: str | None = None


class SyncResultOut(BaseModel):
    request_id: UUID | None = None
    accepted_count: int = 0
    errors_count: int = 0
    errors: list[SyncErrorItem] = Field(default_factory=list)
