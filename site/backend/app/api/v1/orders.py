from uuid import UUID

from fastapi import APIRouter, Depends, Header, Query
from sqlalchemy.orm import Session

from app.api.dependencies.auth import (
    get_admin_db,
    get_rls_db,
    require_approved_user,
)
from app.api.exceptions import ApiException
from app.domain.user_context import CurrentUser
from app.schemas.orders import (
    CreateOrderRequest,
    ManagerContactOut,
    OrderOut,
    OrderStatusUpdateRequest,
)
from app.services.orders_service import OrdersError, OrdersService

router = APIRouter(prefix="/orders", tags=["Orders"])


def get_orders_service(
    user: CurrentUser = Depends(require_approved_user),
    db: Session = Depends(get_rls_db),
    admin_db: Session = Depends(get_admin_db),
) -> OrdersService:
    return OrdersService(db, admin_db, user_id=user.id)


def _map_error(exc: OrdersError) -> ApiException:
    status = 422
    if exc.code == "FORBIDDEN":
        status = 403
    elif exc.code == "NOT_FOUND":
        status = 404
    elif exc.code == "ORDER_STATUS_CONFLICT":
        status = 409
    return ApiException(status, exc.code, exc.message, subcode=exc.subcode)


@router.get("", response_model=list[OrderOut])
def list_orders(
    svc: OrdersService = Depends(get_orders_service),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
) -> list[OrderOut]:
    return svc.list_orders(limit=limit, offset=offset)


@router.post("", response_model=OrderOut, status_code=201)
def create_order(
    body: CreateOrderRequest,
    user: CurrentUser = Depends(require_approved_user),
    svc: OrdersService = Depends(get_orders_service),
    idempotency_key: str | None = Header(None, alias="Idempotency-Key"),
) -> OrderOut:
    try:
        return svc.create_order(user, body, idempotency_key)
    except OrdersError as exc:
        raise _map_error(exc) from exc


@router.get("/{order_id}", response_model=OrderOut)
def get_order(
    order_id: UUID,
    user: CurrentUser = Depends(require_approved_user),
    svc: OrdersService = Depends(get_orders_service),
) -> OrderOut:
    try:
        return svc.get_order(order_id)
    except OrdersError as exc:
        raise _map_error(exc) from exc


@router.get("/{order_id}/manager-contact", response_model=ManagerContactOut)
def manager_contact(
    order_id: UUID,
    user: CurrentUser = Depends(require_approved_user),
    svc: OrdersService = Depends(get_orders_service),
) -> ManagerContactOut:
    try:
        return svc.get_manager_contact(order_id)
    except OrdersError as exc:
        raise _map_error(exc) from exc


@router.patch("/{order_id}/status", response_model=OrderOut)
def update_status(
    order_id: UUID,
    body: OrderStatusUpdateRequest,
    user: CurrentUser = Depends(require_approved_user),
    svc: OrdersService = Depends(get_orders_service),
) -> OrderOut:
    try:
        return svc.update_status(user, order_id, body)
    except OrdersError as exc:
        raise _map_error(exc) from exc


