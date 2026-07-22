from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies.auth import get_admin_db, get_current_user, get_rls_db, load_profile
from app.api.exceptions import ApiException
from app.core.database import set_rls_user
from app.domain.admin_role import effective_admin_role
from app.domain.user_context import CurrentUser
from app.repositories.admin_users import AdminUsersRepository
from app.repositories.users import UsersRepository
from app.schemas.auth import ClientOut, UpdateUserProfileRequest, UserProfile
from app.schemas.orders import ManagerContactOut
from app.schemas.stats import PurchaseStatsOut
from app.services.orders_service import build_manager_contact
from app.services.purchase_stats_service import PurchaseStatsService

router = APIRouter(tags=["Users"])


def _profile_from_user(
    user: CurrentUser,
    repo: UsersRepository,
    admin_db: Session | None = None,
) -> UserProfile:
    row = repo.get_by_id(user.id) or {}
    clients = repo.list_clients_for_user(user.id)
    default_client_id = repo.get_default_client_id(user.id)
    default_address = None
    if clients:
        default_address = clients[0].get("delivery_address")
    admin_role = None
    is_staff = bool(row.get("is_staff")) if row else user.is_staff
    is_approved = bool(row.get("is_approved")) if row else user.is_approved
    if is_staff and admin_db is not None:
        raw_role = AdminUsersRepository(admin_db).get_admin_role(user.id)
        admin_role = effective_admin_role(raw_role)
    return UserProfile(
        user_id=user.id,
        username=row.get("username") or user.username,
        full_name=row.get("full_name"),
        email=row.get("email"),
        phone=row.get("phone"),
        is_approved=is_approved,
        is_staff=is_staff,
        admin_role=admin_role,
        needs_password_setup=row.get("password_set_at") is None
        and not row.get("is_staff"),
        roles=user.roles,
        default_delivery_address=default_address,
        default_client_id=default_client_id,
    )


def _client_out(row: dict) -> ClientOut:
    return ClientOut(
        id=row["id"],
        external_id_1c=row["external_id_1c"],
        name=row["name"],
        delivery_address=row.get("delivery_address"),
        client_type=row.get("client_type"),
        inn=row.get("inn"),
        is_default=bool(row.get("is_default")),
    )


@router.get("/me", response_model=UserProfile)
def me(
    user: CurrentUser = Depends(load_profile),
    db: Session = Depends(get_rls_db),
    admin_db: Session = Depends(get_admin_db),
) -> UserProfile:
    return _profile_from_user(user, UsersRepository(db), admin_db)


@router.patch("/me", response_model=UserProfile)
def update_me(
    body: UpdateUserProfileRequest,
    user: CurrentUser = Depends(load_profile),
    db: Session = Depends(get_rls_db),
    admin_db: Session = Depends(get_admin_db),
) -> UserProfile:
    repo = UsersRepository(db)
    updates = body.model_dump(exclude_unset=True)
    if not updates:
        return _profile_from_user(user, repo, admin_db)
    try:
        repo.update_profile(user.id, updates)
        db.commit()
        set_rls_user(db, user.id)
    except IntegrityError as exc:
        db.rollback()
        raise ApiException(
            422,
            "VALIDATION_ERROR",
            "Email уже используется другим пользователем",
            subcode="EMAIL_ALREADY_TAKEN",
        ) from exc
    return _profile_from_user(user, repo, admin_db)


@router.get("/me/stats", response_model=PurchaseStatsOut)
def my_purchase_stats(
    user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_rls_db),
) -> PurchaseStatsOut:
    return PurchaseStatsService(db, user_id=user.id).get_stats()


@router.get("/me/manager", response_model=ManagerContactOut)
def my_manager(
    user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_rls_db),
) -> ManagerContactOut:
    manager = UsersRepository(db).get_manager_for_user(user.id)
    if not manager:
        raise ApiException(404, "NOT_FOUND", "Менеджер не назначен")
    return build_manager_contact(manager)


@router.get("/clients", response_model=list[ClientOut])
def list_clients(
    user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_rls_db),
) -> list[ClientOut]:
    rows = UsersRepository(db).list_clients_for_user(user.id)
    return [_client_out(r) for r in rows]


@router.patch("/clients/{client_id}/default", status_code=204)
def set_default_client(
    client_id: UUID,
    user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_rls_db),
) -> None:
    repo = UsersRepository(db)
    if not repo.set_default_client(user.id, client_id):
        raise ApiException(404, "NOT_FOUND", "Контрагент не найден или недоступен")
    db.commit()
    set_rls_user(db, user.id)
