from typing import Annotated, Literal
from uuid import UUID

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.api.exceptions import ApiException
from app.core.database import get_admin_db, get_db, set_rls_user
from app.domain.admin_role import has_full_admin_access, has_platform_access
from app.domain.user_context import CurrentUser
from app.repositories.users import UsersRepository
from app.services.auth_service import AuthError, AuthService

bearer_scheme = HTTPBearer(auto_error=False)


def get_auth_service(admin_db: Session = Depends(get_admin_db)) -> AuthService:
    return AuthService(admin_db)


def get_current_user(
    credentials: Annotated[
        HTTPAuthorizationCredentials | None, Depends(bearer_scheme)
    ],
    auth: AuthService = Depends(get_auth_service),
) -> CurrentUser:
    if not credentials or credentials.scheme.lower() != "bearer":
        raise ApiException(
            401,
            "AUTH_ERROR",
            "Missing bearer token",
            subcode="TOKEN_MISSING",
        )
    try:
        return auth.resolve_user(credentials.credentials)
    except AuthError as exc:
        raise ApiException(
            401, exc.code, exc.message, subcode=exc.subcode
        ) from exc


def get_rls_db(
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Session:
    set_rls_user(db, current_user.id)
    return db


def require_approved_user(
    current_user: CurrentUser = Depends(get_current_user),
) -> CurrentUser:
    if not current_user.is_approved:
        raise ApiException(
            403,
            "FORBIDDEN",
            "User account is not approved",
            subcode="USER_NOT_APPROVED",
        )
    return current_user


def load_profile(
    current_user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_rls_db),
) -> CurrentUser:
    row = UsersRepository(db).get_by_id(current_user.id)
    if not row:
        raise ApiException(401, "AUTH_ERROR", "User not found", subcode="USER_NOT_FOUND")
    roles = UsersRepository(db).list_roles_for_user(current_user.id)
    return CurrentUser(
        id=current_user.id,
        username=row["username"],
        full_name=row.get("full_name"),
        is_approved=bool(row.get("is_approved")) or current_user.is_approved,
        is_staff=bool(row.get("is_staff")) or current_user.is_staff,
        password_set_at=row.get("password_set_at"),
        roles=roles,
        client_ids=current_user.client_ids,
    )


def require_staff_user(
    current_user: CurrentUser = Depends(get_current_user),
    admin_db: Session = Depends(get_admin_db),
) -> CurrentUser:
    from app.repositories.admin_users import AdminUsersRepository

    if not AdminUsersRepository(admin_db).is_staff(current_user.id):
        raise ApiException(
            403,
            "FORBIDDEN",
            "Staff access required",
            subcode="STAFF_REQUIRED",
        )
    return current_user


def require_admin_role(required: Literal["full", "codes_only"]):
    """Staff with at least the given admin_role (NULL staff = full)."""

    def _dep(
        staff: CurrentUser = Depends(require_staff_user),
        admin_db: Session = Depends(get_admin_db),
    ) -> CurrentUser:
        from app.repositories.admin_users import AdminUsersRepository

        raw = AdminUsersRepository(admin_db).get_admin_role(staff.id)
        if required == "full" and not has_full_admin_access(raw):
            raise ApiException(
                403,
                "FORBIDDEN",
                "Full admin role required",
                subcode="ADMIN_ROLE_FULL_REQUIRED",
            )
        return staff

    return _dep


def require_platform_role(
    staff: CurrentUser = Depends(require_staff_user),
    admin_db: Session = Depends(get_admin_db),
) -> CurrentUser:
    from app.repositories.admin_users import AdminUsersRepository

    raw = AdminUsersRepository(admin_db).get_admin_role(staff.id)
    if not has_platform_access(raw):
        raise ApiException(
            403,
            "FORBIDDEN",
            "Platform admin role required",
            subcode="ADMIN_ROLE_PLATFORM_REQUIRED",
        )
    return staff


def assert_full_admin_role(user_id: UUID, admin_db: Session) -> None:
    from app.repositories.admin_users import AdminUsersRepository

    if not has_full_admin_access(AdminUsersRepository(admin_db).get_admin_role(user_id)):
        raise ApiException(
            403,
            "FORBIDDEN",
            "Full admin role required",
            subcode="ADMIN_ROLE_FULL_REQUIRED",
        )
