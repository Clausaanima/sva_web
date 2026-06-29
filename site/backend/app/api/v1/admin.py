from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.dependencies.auth import require_staff_user
from app.api.exceptions import ApiException
from app.core.database import get_admin_db
from app.domain.user_context import CurrentUser
from app.schemas.admin import (
    AdminClientListItem,
    AdminOverview,
    AdminUserDetail,
    AdminUserListItem,
    ClientSearchItem,
    CreateAdminUserRequest,
    IssueAccessCodeRequest,
    IssueAccessCodeResponse,
    LinkClientRequest,
    MessagePreviewRequest,
    MessagePreviewResponse,
    MessageTemplateOut,
    UpdateAdminUserRequest,
)
from app.services.admin_service import AdminError, AdminService

router = APIRouter(prefix="/admin", tags=["Admin"])


def _map(exc: AdminError) -> ApiException:
    status = 400
    if exc.subcode in ("USER_NOT_FOUND", "NOT_FOUND", "CLIENT_NOT_FOUND"):
        status = 404
    elif exc.subcode in ("USER_NOT_APPROVED", "CLIENT_LINK_REQUIRED", "STAFF_REQUIRED"):
        status = 403
    elif exc.subcode in ("USERNAME_TAKEN", "CLIENT_ALREADY_LINKED"):
        status = 409
    return ApiException(status, "ADMIN_ERROR", exc.message, subcode=exc.subcode)


def _detail(data: dict) -> AdminUserDetail:
    return AdminUserDetail(
        id=data["id"],
        username=data["username"],
        full_name=data.get("full_name"),
        email=data.get("email"),
        phone=data.get("phone"),
        is_approved=bool(data.get("is_approved")),
        password_set_at=data.get("password_set_at"),
        clients=[
            {
                "id": c["id"],
                "external_id_1c": c["external_id_1c"],
                "name": c["name"],
                "inn": c.get("inn"),
                "is_default": bool(c.get("is_default")),
                "role_in_client": c.get("role_in_client"),
            }
            for c in data.get("clients", [])
        ],
        active_invite=data.get("active_invite"),
        audit=data.get("audit", []),
        issued_access_code=data.get("issued_access_code"),
    )


@router.get("/users", response_model=list[AdminUserListItem])
def list_users(
    q: str | None = None,
    pending_activation: bool | None = None,
    approved: bool | None = None,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> list[AdminUserListItem]:
    rows = AdminService(db).list_users(
        q=q,
        pending_activation=pending_activation,
        approved=approved,
    )
    return [AdminUserListItem.model_validate(r) for r in rows]


@router.post("/users", response_model=AdminUserDetail, status_code=201)
def create_user(
    body: CreateAdminUserRequest,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> AdminUserDetail:
    try:
        data = AdminService(db).create_user(
            username=body.username,
            full_name=body.full_name,
            email=body.email,
            phone=body.phone,
            is_approved=body.is_approved,
            client_id=body.client_id,
            client_ids=body.client_ids or None,
            client_role=body.client_role,
            issue_code=body.issue_code,
            actor_id=staff.id,
        )
        return _detail(data)
    except AdminError as exc:
        raise _map(exc) from exc


@router.get("/users/{user_id}", response_model=AdminUserDetail)
def get_user(
    user_id: UUID,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> AdminUserDetail:
    data = AdminService(db).get_user(user_id)
    if not data:
        raise ApiException(404, "ADMIN_ERROR", "User not found", subcode="USER_NOT_FOUND")
    return _detail(data)


@router.patch("/users/{user_id}", response_model=AdminUserDetail)
def update_user(
    user_id: UUID,
    body: UpdateAdminUserRequest,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> AdminUserDetail:
    try:
        data = AdminService(db).update_user(
            user_id,
            full_name=body.full_name,
            email=body.email,
            phone=body.phone,
            is_approved=body.is_approved,
            actor_id=staff.id,
        )
        return _detail(data)
    except AdminError as exc:
        raise _map(exc) from exc


@router.post("/users/{user_id}/clients", response_model=AdminUserDetail)
def link_client(
    user_id: UUID,
    body: LinkClientRequest,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> AdminUserDetail:
    try:
        data = AdminService(db).link_client(
            user_id,
            body.client_id,
            is_default=body.is_default,
            role_in_client=body.role_in_client,
            actor_id=staff.id,
        )
        return _detail(data)
    except AdminError as exc:
        raise _map(exc) from exc


@router.delete("/users/{user_id}/clients/{client_id}", response_model=AdminUserDetail)
def unlink_client(
    user_id: UUID,
    client_id: UUID,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> AdminUserDetail:
    try:
        data = AdminService(db).unlink_client(user_id, client_id, staff.id)
        return _detail(data)
    except AdminError as exc:
        raise _map(exc) from exc


@router.post("/users/{user_id}/access-code", response_model=IssueAccessCodeResponse)
def issue_access_code(
    user_id: UUID,
    body: IssueAccessCodeRequest,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> IssueAccessCodeResponse:
    try:
        code = AdminService(db).issue_access_code(
            user_id, purpose=body.purpose, actor_id=staff.id
        )
        return IssueAccessCodeResponse(access_code=code)
    except AdminError as exc:
        raise _map(exc) from exc


@router.post("/users/{user_id}/reset-password", response_model=IssueAccessCodeResponse)
def reset_password(
    user_id: UUID,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> IssueAccessCodeResponse:
    try:
        code = AdminService(db).reset_password(user_id, staff.id)
        return IssueAccessCodeResponse(access_code=code)
    except AdminError as exc:
        raise _map(exc) from exc


@router.get("/overview", response_model=AdminOverview)
def admin_overview(
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> AdminOverview:
    return AdminOverview.model_validate(AdminService(db).overview())


@router.get("/clients", response_model=list[AdminClientListItem])
def list_clients(
    q: str | None = None,
    unlinked_only: bool = False,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> list[AdminClientListItem]:
    rows = AdminService(db).list_clients(q=q, unlinked_only=unlinked_only)
    return [AdminClientListItem.model_validate(r) for r in rows]


@router.get("/clients/search", response_model=list[ClientSearchItem])
def search_clients(
    q: str = Query("", min_length=0),
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> list[ClientSearchItem]:
    rows = AdminService(db).search_clients(q) if q.strip() else AdminService(db).list_clients(limit=50)
    return [ClientSearchItem.model_validate(r) for r in rows]


@router.get("/message-templates", response_model=list[MessageTemplateOut])
def list_templates(
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> list[MessageTemplateOut]:
    return [
        MessageTemplateOut(id=r["id"], title=r["title"])
        for r in AdminService(db).list_templates()
    ]


@router.post("/message-templates/preview", response_model=MessagePreviewResponse)
def preview_message(
    body: MessagePreviewRequest,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> MessagePreviewResponse:
    try:
        text = AdminService(db).preview_message(
            body.template_id,
            body.user_id,
            access_code=body.access_code,
            actor_name=staff.full_name or staff.username,
        )
        return MessagePreviewResponse(text=text)
    except AdminError as exc:
        raise _map(exc) from exc
