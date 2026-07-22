from __future__ import annotations

import re
from datetime import UTC, datetime, timedelta
from uuid import UUID

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.repositories.refresh_tokens import RefreshTokensRepository
from app.repositories.user_invites import UserInvitesRepository
from app.repositories.users import UsersRepository
from app.security import jwt_tokens
from app.security.access_codes import (
    access_code_lookup_hashes,
    generate_access_code,
    hash_access_code,
    is_valid_access_code_format,
    normalize_access_code,
)
from app.security.passwords import hash_password

INVITE_TTL_DAYS = 7
_PASSWORD_MIN_LEN = 10
_PASSWORD_RE = re.compile(r"(?=.*[A-Za-z])(?=.*\d)")


class AccessCodeService:
    def __init__(self, db: Session) -> None:
        self._db = db
        self._invites = UserInvitesRepository(db)
        self._users = UsersRepository(db)
        self._refresh = RefreshTokensRepository(db)

    def preview(self, raw_code: str) -> dict:
        invite = self._resolve_invite(raw_code)
        user_id = UUID(str(invite["user_id"]))
        clients_raw = self._users.list_clients_for_user(user_id)
        clients = [
            {
                "name": row["name"],
                "inn": row.get("inn"),
                "client_type": row.get("client_type"),
                "is_default": bool(row.get("is_default")),
            }
            for row in clients_raw
        ]
        exp = invite["expires_at"]
        if exp is not None and exp.tzinfo is None:
            exp = exp.replace(tzinfo=UTC)
        return {
            "ok": True,
            "username": invite["username"],
            "full_name": invite.get("full_name"),
            "purpose": invite.get("purpose") or "first_access",
            "clients": clients,
            "expires_at": exp,
        }

    def activate(self, raw_code: str, password: str) -> tuple[str, str]:
        self._validate_password(password)
        invite = self._resolve_invite(raw_code)
        user_id = UUID(str(invite["user_id"]))
        self._users.set_password_hash(user_id, hash_password(password))
        self._invites.mark_used(UUID(str(invite["id"])))
        self._refresh.revoke_all_for_user(user_id)
        sv = self._users.bump_session_version(user_id)
        access = jwt_tokens.create_access_token(user_id, session_version=sv)
        refresh, jti, exp = jwt_tokens.create_refresh_token(user_id)
        self._refresh.store(user_id, jti, exp)
        self._db.commit()
        return access, refresh

    def issue_code(
        self,
        user_id: UUID,
        *,
        purpose: str,
        created_by: UUID | None,
    ) -> str:
        user = self._users.get_auth_row(user_id)
        if not user:
            raise AccessCodeError("USER_NOT_FOUND", "User not found")
        if user.get("is_staff"):
            raise AccessCodeError("VALIDATION_ERROR", "Cannot issue code for staff user")
        if not user.get("is_approved"):
            raise AccessCodeError(
                "USER_NOT_APPROVED",
                "User is not approved",
            )
        if int(user.get("client_link_count") or 0) < 1:
            raise AccessCodeError(
                "CLIENT_LINK_REQUIRED",
                "Link at least one client before issuing a code",
            )
        self._invites.revoke_active_for_user(user_id)
        plain = generate_access_code()
        normalized = normalize_access_code(plain)
        expires = datetime.now(UTC) + timedelta(days=INVITE_TTL_DAYS)
        pepper = get_settings().access_code_pepper
        self._invites.create(
            user_id,
            hash_access_code(normalized, pepper=pepper),
            expires,
            purpose,
            created_by,
        )
        self._db.flush()
        return plain

    def _resolve_invite(self, raw_code: str) -> dict:
        normalized = normalize_access_code(raw_code)
        if not is_valid_access_code_format(normalized):
            raise AccessCodeError(
                "ACCESS_CODE_INVALID",
                "Invalid access code format",
            )
        invite = None
        pepper = get_settings().access_code_pepper
        for code_hash in access_code_lookup_hashes(normalized, pepper=pepper):
            invite = self._invites.find_active_by_hash(code_hash)
            if invite:
                break
        if not invite:
            raise AccessCodeError(
                "ACCESS_CODE_INVALID",
                "Access code is invalid or expired",
            )
        exp = invite["expires_at"]
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=UTC)
        if exp < datetime.now(UTC):
            raise AccessCodeError(
                "ACCESS_CODE_EXPIRED",
                "Access code has expired",
            )
        if not invite.get("is_approved"):
            raise AccessCodeError(
                "USER_NOT_APPROVED",
                "Access is not approved yet",
            )
        if int(invite.get("client_link_count") or 0) < 1:
            raise AccessCodeError(
                "CLIENT_LINK_REQUIRED",
                "Account is not fully configured",
            )
        return invite

    def _validate_password(self, password: str) -> None:
        if len(password) < _PASSWORD_MIN_LEN:
            raise AccessCodeError(
                "VALIDATION_ERROR",
                "Password must be at least 10 characters",
            )
        if not _PASSWORD_RE.search(password):
            raise AccessCodeError(
                "VALIDATION_ERROR",
                "Password must contain letters and digits",
            )


class AccessCodeError(Exception):
    def __init__(self, subcode: str, message: str) -> None:
        self.subcode = subcode
        self.message = message
        super().__init__(message)
