from __future__ import annotations

from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy.orm import Session

from app.domain.user_context import CurrentUser
from app.repositories.refresh_tokens import RefreshTokensRepository
from app.repositories.users import UsersRepository
from app.security import jwt_tokens
from app.security.passwords import verify_password


class AuthError(Exception):
    def __init__(self, code: str, message: str, subcode: str | None = None) -> None:
        self.code = code
        self.message = message
        self.subcode = subcode
        super().__init__(message)


class AuthService:
    def __init__(self, admin_db: Session, api_db: Session | None = None) -> None:
        self._admin_db = admin_db
        self._api_db = api_db
        self._users = UsersRepository(admin_db)
        self._refresh = RefreshTokensRepository(admin_db)

    def login(self, username: str, password: str) -> tuple[str, str]:
        user = self._users.get_by_username(username)
        if not user or not verify_password(password, user["password_hash"]):
            raise AuthError(
                "AUTH_ERROR",
                "Invalid username or password",
                subcode="INVALID_CREDENTIALS",
            )
        if not user.get("is_staff") and user.get("password_set_at") is None:
            raise AuthError(
                "AUTH_ERROR",
                "Use first login with your access code",
                subcode="PASSWORD_NOT_SET",
            )
        user_id = UUID(str(user["id"]))
        sv = int(user.get("session_version") or 0)
        access = jwt_tokens.create_access_token(user_id, session_version=sv)
        refresh, jti, exp = jwt_tokens.create_refresh_token(user_id)
        self._refresh.store(user_id, jti, exp)
        self._admin_db.commit()
        return access, refresh

    def refresh(self, refresh_token: str) -> tuple[str, str]:
        try:
            payload = jwt_tokens.decode_token(refresh_token)
        except ValueError as exc:
            raise AuthError(
                "AUTH_ERROR",
                "Invalid refresh token",
                subcode="TOKEN_INVALID",
            ) from exc
        if payload.typ != jwt_tokens.TOKEN_TYPE_REFRESH:
            raise AuthError(
                "AUTH_ERROR",
                "Invalid refresh token",
                subcode="TOKEN_INVALID",
            )
        jti = UUID(payload.jti)
        # H3-4: атомарный revoke+read — параллельный refresh с тем же токеном
        # получит None и упадёт с TOKEN_REVOKED, не выдав второй пары токенов.
        stored = self._refresh.revoke_and_get(jti)
        if not stored:
            raise AuthError(
                "AUTH_ERROR",
                "Refresh token revoked or unknown",
                subcode="TOKEN_REVOKED",
            )
        exp = stored["expires_at"]
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=UTC)
        if exp < datetime.now(UTC):
            # Токен уже отозван выше — дополнительный revoke не нужен.
            raise AuthError(
                "AUTH_ERROR",
                "Refresh token expired",
                subcode="TOKEN_EXPIRED",
            )
        user_id = UUID(str(stored["user_id"]))
        if str(user_id) != payload.sub:
            raise AuthError(
                "AUTH_ERROR",
                "Invalid refresh token",
                subcode="TOKEN_INVALID",
            )
        row = self._users.get_by_id(user_id) or {}
        sv = int(row.get("session_version") or 0)
        access = jwt_tokens.create_access_token(user_id, session_version=sv)
        new_refresh, new_jti, new_exp = jwt_tokens.create_refresh_token(user_id)
        self._refresh.store(user_id, new_jti, new_exp)
        self._admin_db.commit()
        return access, new_refresh

    def logout(
        self,
        *,
        refresh_token: str | None = None,
        access_token: str | None = None,
    ) -> None:
        user_id = self._user_id_from_logout_tokens(refresh_token, access_token)
        if user_id is None:
            return
        self._invalidate_user_sessions(user_id)

    def _user_id_from_logout_tokens(
        self,
        refresh_token: str | None,
        access_token: str | None,
    ) -> UUID | None:
        for raw, expected_typ in (
            (refresh_token, jwt_tokens.TOKEN_TYPE_REFRESH),
            (access_token, jwt_tokens.TOKEN_TYPE_ACCESS),
        ):
            if not raw:
                continue
            try:
                payload = jwt_tokens.decode_token(raw)
            except ValueError:
                continue
            if payload.typ == expected_typ:
                return UUID(payload.sub)
        return None

    def _invalidate_user_sessions(self, user_id: UUID) -> None:
        self._refresh.revoke_all_for_user(user_id)
        self._users.bump_session_version(user_id)
        self._admin_db.commit()

    def resolve_user(self, access_token: str) -> CurrentUser:
        try:
            payload = jwt_tokens.decode_token(access_token)
        except ValueError as exc:
            raise AuthError(
                "AUTH_ERROR",
                "Invalid or expired access token",
                subcode="TOKEN_INVALID",
            ) from exc
        if payload.typ != jwt_tokens.TOKEN_TYPE_ACCESS:
            raise AuthError(
                "AUTH_ERROR",
                "Invalid access token",
                subcode="TOKEN_INVALID",
            )
        user_id = UUID(payload.sub)
        user = self._users.get_by_id(user_id)
        if not user:
            raise AuthError(
                "AUTH_ERROR",
                "User not found",
                subcode="USER_NOT_FOUND",
            )
        if int(user.get("session_version") or 0) != payload.session_version:
            raise AuthError(
                "AUTH_ERROR",
                "Session ended",
                subcode="TOKEN_REVOKED",
            )
        roles = self._users.list_roles_for_user(user_id)
        client_ids = self._users.list_client_ids(user_id)
        full = self._users.get_by_id(user_id) or user
        return CurrentUser(
            id=user_id,
            username=user["username"],
            full_name=full.get("full_name"),
            is_approved=bool(full.get("is_approved")),
            is_staff=bool(full.get("is_staff")),
            password_set_at=full.get("password_set_at"),
            roles=roles,
            client_ids=client_ids,
        )

    def profile(self, db: Session, user: CurrentUser) -> CurrentUser:
        roles = UsersRepository(db).list_roles_for_user(user.id)
        row = UsersRepository(db).get_by_id(user.id) or {}
        return CurrentUser(
            id=user.id,
            username=user.username,
            full_name=user.full_name,
            is_approved=user.is_approved,
            is_staff=bool(row.get("is_staff")),
            password_set_at=row.get("password_set_at"),
            roles=roles,
            client_ids=user.client_ids,
        )
