from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy.orm import Session

from app.api.dependencies.auth import require_admin_role, require_staff_user
from app.api.dependencies.sync_1c import get_sync_1c_service
from app.api.exceptions import ApiException
from app.core.database import get_admin_db
from app.domain.user_context import CurrentUser
from app.schemas.admin import (
    Admin1cClientsImportResult,
    Admin1cClientsPreview,
    Admin1cTransitImportResult,
    Admin1cTransitPreview,
    AdminClientListItem,
    AdminManagerListItem,
    AdminManagerOut,
    AdminOverview,
    AdminUserDetail,
    AdminUserListItem,
    ClientSearchItem,
    CreateAdminManagerRequest,
    CreateAdminUserRequest,
    IssueAccessCodeRequest,
    IssueAccessCodeResponse,
    LinkClientRequest,
    LinkManagerRequest,
    ManagerSearchItem,
    MessagePreviewRequest,
    MessagePreviewResponse,
    MessageTemplateOut,
    UpdateAdminManagerRequest,
    UpdateAdminUserRequest,
)
from app.services.admin_service import AdminError, AdminService
from app.services.invite_urls import INVITE_TTL_DAYS, build_invite_url
from app.services.sync_1c_service import Sync1cService
from app.services.sync_1c_upload import SyncUploadError, read_sync_upload

router = APIRouter(prefix="/admin", tags=["Admin"])


def _map(exc: AdminError) -> ApiException:
    status = 400
    if exc.subcode in ("USER_NOT_FOUND", "NOT_FOUND", "CLIENT_NOT_FOUND", "MANAGER_NOT_FOUND"):
        status = 404
    elif exc.subcode in ("USER_NOT_APPROVED", "CLIENT_LINK_REQUIRED", "STAFF_REQUIRED"):
        status = 403
    elif exc.subcode in ("USERNAME_TAKEN", "CLIENT_ALREADY_LINKED"):
        status = 409
    return ApiException(status, "ADMIN_ERROR", exc.message, subcode=exc.subcode)


def _map_upload_error(exc: SyncUploadError) -> ApiException:
    return ApiException(400, "ADMIN_ERROR", exc.message, subcode=exc.subcode)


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
        managers=[
            {
                "id": m["id"],
                "external_id_1c": m.get("external_id_1c"),
                "full_name": m["full_name"],
                "phone": m.get("phone"),
                "email": m.get("email"),
                "social_link": m.get("social_link"),
                "is_default": bool(m.get("is_default")),
            }
            for m in data.get("managers", [])
        ],
        active_invite=data.get("active_invite"),
        audit=data.get("audit", []),
        issued_access_code=data.get("issued_access_code"),
        issued_invite_url=data.get("issued_invite_url"),
    )


@router.get("/users", response_model=list[AdminUserListItem])
def list_users(
    q: str | None = None,
    pending_activation: bool | None = None,
    approved: bool | None = None,
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> list[AdminUserListItem]:
    rows = AdminService(db).list_users(
        q=q,
        pending_activation=pending_activation,
        approved=approved,
        limit=limit,
        offset=offset,
    )
    return [AdminUserListItem.model_validate(r) for r in rows]


@router.post("/users", response_model=AdminUserDetail, status_code=201)
def create_user(
    body: CreateAdminUserRequest,
    staff: CurrentUser = Depends(require_admin_role("full")),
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
    staff: CurrentUser = Depends(require_admin_role("full")),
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
    staff: CurrentUser = Depends(require_admin_role("full")),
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
    staff: CurrentUser = Depends(require_admin_role("full")),
    db: Session = Depends(get_admin_db),
) -> AdminUserDetail:
    try:
        data = AdminService(db).unlink_client(user_id, client_id, staff.id)
        return _detail(data)
    except AdminError as exc:
        raise _map(exc) from exc


@router.post("/users/{user_id}/managers", response_model=AdminUserDetail)
def link_manager(
    user_id: UUID,
    body: LinkManagerRequest,
    staff: CurrentUser = Depends(require_admin_role("full")),
    db: Session = Depends(get_admin_db),
) -> AdminUserDetail:
    try:
        data = AdminService(db).link_manager(
            user_id,
            body.manager_id,
            is_default=body.is_default,
            actor_id=staff.id,
        )
        return _detail(data)
    except AdminError as exc:
        raise _map(exc) from exc


@router.delete(
    "/users/{user_id}/managers/{manager_id}", response_model=AdminUserDetail
)
def unlink_manager(
    user_id: UUID,
    manager_id: UUID,
    staff: CurrentUser = Depends(require_admin_role("full")),
    db: Session = Depends(get_admin_db),
) -> AdminUserDetail:
    try:
        data = AdminService(db).unlink_manager(user_id, manager_id, staff.id)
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
        return IssueAccessCodeResponse(
            access_code=code,
            invite_url=build_invite_url(body.purpose, code),
            expires_in_days=INVITE_TTL_DAYS,
        )
    except AdminError as exc:
        raise _map(exc) from exc


@router.post("/users/{user_id}/reset-password", response_model=IssueAccessCodeResponse)
def reset_password(
    user_id: UUID,
    staff: CurrentUser = Depends(require_admin_role("full")),
    db: Session = Depends(get_admin_db),
) -> IssueAccessCodeResponse:
    try:
        code = AdminService(db).reset_password(user_id, staff.id)
        return IssueAccessCodeResponse(
            access_code=code,
            invite_url=build_invite_url("password_reset", code),
            expires_in_days=INVITE_TTL_DAYS,
        )
    except AdminError as exc:
        raise _map(exc) from exc


@router.get("/overview", response_model=AdminOverview)
def admin_overview(
    staff: CurrentUser = Depends(require_admin_role("full")),
    db: Session = Depends(get_admin_db),
) -> AdminOverview:
    return AdminOverview.model_validate(AdminService(db).overview())


@router.get("/clients", response_model=list[AdminClientListItem])
def list_clients(
    q: str | None = None,
    unlinked_only: bool = False,
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    staff: CurrentUser = Depends(require_admin_role("full")),
    db: Session = Depends(get_admin_db),
) -> list[AdminClientListItem]:
    rows = AdminService(db).list_clients(
        q=q, unlinked_only=unlinked_only, limit=limit, offset=offset
    )
    return [AdminClientListItem.model_validate(r) for r in rows]


@router.get("/clients/search", response_model=list[ClientSearchItem])
def search_clients(
    q: str = Query("", min_length=0),
    limit: int = Query(50, ge=1, le=100),
    staff: CurrentUser = Depends(require_admin_role("full")),
    db: Session = Depends(get_admin_db),
) -> list[ClientSearchItem]:
    rows = (
        AdminService(db).search_clients(q)
        if q.strip()
        else AdminService(db).list_clients(limit=limit)
    )
    return [ClientSearchItem.model_validate(r) for r in rows]


@router.get("/managers", response_model=list[AdminManagerListItem])
def list_managers(
    q: str | None = None,
    unlinked_only: bool = False,
    include_inactive: bool = False,
    limit: int = Query(50, ge=1, le=100),
    staff: CurrentUser = Depends(require_admin_role("full")),
    db: Session = Depends(get_admin_db),
) -> list[AdminManagerListItem]:
    rows = AdminService(db).list_managers(
        q=q,
        unlinked_only=unlinked_only,
        active_only=not include_inactive,
        limit=limit,
    )
    return [AdminManagerListItem.model_validate(r) for r in rows]


@router.get("/managers/search", response_model=list[ManagerSearchItem])
def search_managers(
    q: str = Query("", min_length=0),
    limit: int = Query(50, ge=1, le=100),
    staff: CurrentUser = Depends(require_admin_role("full")),
    db: Session = Depends(get_admin_db),
) -> list[ManagerSearchItem]:
    rows = (
        AdminService(db).search_managers(q)
        if q.strip()
        else AdminService(db).list_managers(limit=limit)
    )
    return [ManagerSearchItem.model_validate(r) for r in rows]


@router.post("/managers", response_model=AdminManagerOut, status_code=201)
def create_manager(
    body: CreateAdminManagerRequest,
    staff: CurrentUser = Depends(require_admin_role("full")),
    db: Session = Depends(get_admin_db),
) -> AdminManagerOut:
    try:
        data = AdminService(db).create_manager(
            full_name=body.full_name,
            phone=body.phone,
            email=body.email,
            social_link=body.social_link,
            external_id_1c=body.external_id_1c,
            is_active=body.is_active,
            actor_id=staff.id,
        )
        return AdminManagerOut.model_validate(data)
    except AdminError as exc:
        raise _map(exc) from exc


@router.get("/managers/{manager_id}", response_model=AdminManagerOut)
def get_manager(
    manager_id: UUID,
    staff: CurrentUser = Depends(require_admin_role("full")),
    db: Session = Depends(get_admin_db),
) -> AdminManagerOut:
    data = AdminService(db).get_manager(manager_id)
    if not data:
        raise ApiException(
            404, "ADMIN_ERROR", "Manager not found", subcode="MANAGER_NOT_FOUND"
        )
    return AdminManagerOut.model_validate(data)


@router.patch("/managers/{manager_id}", response_model=AdminManagerOut)
def update_manager(
    manager_id: UUID,
    body: UpdateAdminManagerRequest,
    staff: CurrentUser = Depends(require_admin_role("full")),
    db: Session = Depends(get_admin_db),
) -> AdminManagerOut:
    try:
        data = AdminService(db).update_manager(
            manager_id,
            full_name=body.full_name,
            phone=body.phone,
            email=body.email,
            social_link=body.social_link,
            external_id_1c=body.external_id_1c,
            is_active=body.is_active,
            actor_id=staff.id,
        )
        return AdminManagerOut.model_validate(data)
    except AdminError as exc:
        raise _map(exc) from exc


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
    staff: CurrentUser = Depends(require_admin_role("full")),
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


@router.post("/sync/1c/clients/preview", response_model=Admin1cClientsPreview)
async def preview_1c_clients(
    request: Request,
    staff: CurrentUser = Depends(require_admin_role("full")),
    svc: Sync1cService = Depends(get_sync_1c_service),
) -> Admin1cClientsPreview:
    try:
        data, file_name = await read_sync_upload(request)
    except SyncUploadError as exc:
        raise _map_upload_error(exc) from exc
    return svc.preview_clients(data, file_name)


@router.post("/sync/1c/clients/import", response_model=Admin1cClientsImportResult)
async def import_1c_clients(
    request: Request,
    staff: CurrentUser = Depends(require_admin_role("full")),
    svc: Sync1cService = Depends(get_sync_1c_service),
) -> Admin1cClientsImportResult:
    try:
        data, file_name = await read_sync_upload(request)
    except SyncUploadError as exc:
        raise _map_upload_error(exc) from exc
    return svc.import_clients(data, file_name, actor_id=staff.id)


@router.post("/sync/1c/transit/preview", response_model=Admin1cTransitPreview)
async def preview_1c_transit(
    request: Request,
    staff: CurrentUser = Depends(require_admin_role("full")),
    svc: Sync1cService = Depends(get_sync_1c_service),
) -> Admin1cTransitPreview:
    try:
        data, file_name = await read_sync_upload(request)
    except SyncUploadError as exc:
        raise _map_upload_error(exc) from exc
    return svc.preview_transit(data, file_name)


@router.post("/sync/1c/transit/import", response_model=Admin1cTransitImportResult)
async def import_1c_transit(
    request: Request,
    staff: CurrentUser = Depends(require_admin_role("full")),
    svc: Sync1cService = Depends(get_sync_1c_service),
) -> Admin1cTransitImportResult:
    try:
        data, file_name = await read_sync_upload(request)
    except SyncUploadError as exc:
        raise _map_upload_error(exc) from exc
    return svc.import_transit(data, file_name, actor_id=staff.id)
