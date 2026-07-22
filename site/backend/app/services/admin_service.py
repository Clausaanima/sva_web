from __future__ import annotations

import re
import secrets
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.repositories.admin_audit import AdminAuditRepository
from app.repositories.admin_managers import AdminManagersRepository
from app.repositories.admin_users import AdminUsersRepository
from app.repositories.message_templates import MessageTemplatesRepository
from app.repositories.refresh_tokens import RefreshTokensRepository
from app.repositories.user_invites import UserInvitesRepository
from app.repositories.users import UsersRepository
from app.security.passwords import hash_password
from app.services.access_code_service import AccessCodeError, AccessCodeService
from app.services.invite_urls import INVITE_TTL_DAYS, build_invite_url, format_clients_list

_USERNAME_RE = re.compile(r"^[a-z0-9_.-]{3,64}$")


class AdminService:
    def __init__(self, db: Session) -> None:
        self._db = db
        self._users = AdminUsersRepository(db)
        self._managers = AdminManagersRepository(db)
        self._audit = AdminAuditRepository(db)
        self._templates = MessageTemplatesRepository(db)
        self._access = AccessCodeService(db)
        self._refresh = RefreshTokensRepository(db)
        self._invites = UserInvitesRepository(db)

    def list_users(self, **filters) -> list[dict]:
        return self._users.list_users(**filters)

    def list_clients(
        self,
        *,
        q: str | None = None,
        unlinked_only: bool = False,
        limit: int = 50,
        offset: int = 0,
    ) -> list[dict]:
        return self._users.list_clients(
            q=q, unlinked_only=unlinked_only, limit=limit, offset=offset
        )

    def list_managers(
        self,
        *,
        q: str | None = None,
        unlinked_only: bool = False,
        active_only: bool = True,
        limit: int = 50,
    ) -> list[dict]:
        return self._managers.list_managers(
            q=q,
            unlinked_only=unlinked_only,
            active_only=active_only,
            limit=limit,
        )

    def search_managers(self, q: str) -> list[dict]:
        return self._managers.list_managers(q=q, active_only=True, limit=30)

    def get_manager(self, manager_id: UUID) -> dict | None:
        return self._managers.get_manager(manager_id)

    def create_manager(
        self,
        *,
        full_name: str,
        phone: str | None,
        email: str | None,
        social_link: str | None,
        external_id_1c: str | None,
        is_active: bool,
        actor_id: UUID,
    ) -> dict:
        manager_id = self._managers.create_manager(
            full_name=full_name.strip(),
            phone=phone,
            email=email,
            social_link=social_link,
            external_id_1c=external_id_1c,
            is_active=is_active,
        )
        self._audit.log(
            actor_id,
            "manager_created",
            meta={"manager_id": str(manager_id), "full_name": full_name.strip()},
        )
        self._db.commit()
        return self._managers.get_manager(manager_id) or {}

    def update_manager(
        self,
        manager_id: UUID,
        *,
        full_name: str | None = None,
        phone: str | None = None,
        email: str | None = None,
        social_link: str | None = None,
        external_id_1c: str | None = None,
        is_active: bool | None = None,
        actor_id: UUID,
    ) -> dict:
        if not self._managers.get_manager(manager_id):
            raise AdminError("MANAGER_NOT_FOUND", "Manager not found")
        self._managers.update_manager(
            manager_id,
            full_name=full_name.strip() if full_name is not None else None,
            phone=phone,
            email=email,
            social_link=social_link,
            external_id_1c=external_id_1c,
            is_active=is_active,
        )
        self._audit.log(
            actor_id,
            "manager_updated",
            meta={"manager_id": str(manager_id)},
        )
        self._db.commit()
        return self._managers.get_manager(manager_id) or {}

    def link_manager(
        self,
        user_id: UUID,
        manager_id: UUID,
        *,
        is_default: bool,
        actor_id: UUID,
    ) -> dict:
        if not self._users.get_user_detail(user_id):
            raise AdminError("USER_NOT_FOUND", "User not found")
        if not self._managers.manager_exists(manager_id):
            raise AdminError("MANAGER_NOT_FOUND", "Manager not found or inactive")
        self._managers.link_manager(
            user_id,
            manager_id,
            is_default=is_default,
            assigned_by=actor_id,
        )
        self._audit.log(
            actor_id,
            "manager_linked",
            user_id,
            {"manager_id": str(manager_id)},
        )
        self._db.commit()
        return self.get_user(user_id) or {}

    def unlink_manager(
        self, user_id: UUID, manager_id: UUID, actor_id: UUID
    ) -> dict:
        if not self._managers.unlink_manager(user_id, manager_id):
            raise AdminError("NOT_FOUND", "Manager link not found")
        self._audit.log(
            actor_id,
            "manager_unlinked",
            user_id,
            {"manager_id": str(manager_id)},
        )
        self._db.commit()
        return self.get_user(user_id) or {}

    def search_clients(self, q: str) -> list[dict]:
        return self._users.list_clients(q=q, limit=30)

    def overview(self) -> dict:
        users = self._users.list_users(limit=10_000)
        clients = self._users.list_clients(limit=10_000)
        managers = self._managers.list_managers(active_only=False, limit=10_000)
        pending = sum(
            1
            for u in users
            if u.get("is_approved") and not u.get("password_set_at")
        )
        unlinked_clients = sum(1 for c in clients if int(c.get("user_count") or 0) == 0)
        unlinked_managers = sum(
            1 for m in managers if int(m.get("user_count") or 0) == 0
        )
        return {
            "users_total": len(users),
            "users_pending_activation": pending,
            "clients_total": len(clients),
            "clients_unlinked": unlinked_clients,
            "managers_total": len(managers),
            "managers_unlinked": unlinked_managers,
        }

    def get_user(self, user_id: UUID) -> dict | None:
        detail = self._users.get_user_detail(user_id)
        if not detail:
            return None
        detail["clients"] = self._users.list_client_links(user_id)
        detail["managers"] = self._managers.list_manager_links(user_id)
        detail["active_invite"] = self._invites.get_active_for_user(user_id)
        detail["audit"] = self._audit.list_for_user(user_id)
        return detail

    def create_user(
        self,
        *,
        username: str,
        full_name: str | None,
        email: str | None,
        phone: str | None,
        is_approved: bool,
        client_id: UUID | None,
        client_ids: list[UUID] | None,
        client_role: str,
        issue_code: bool,
        actor_id: UUID,
    ) -> dict:
        uname = username.strip().lower()
        if not _USERNAME_RE.match(uname):
            raise AdminError(
                "VALIDATION_ERROR",
                "Username: 3–64 chars, a-z, 0-9, . _ -",
            )
        placeholder = hash_password(secrets.token_urlsafe(32))
        try:
            user_id = self._users.create_user(
                username=uname,
                password_hash=placeholder,
                full_name=full_name,
                email=email,
                phone=phone,
                is_approved=is_approved,
            )
        except IntegrityError as exc:
            raise AdminError(
                "USERNAME_TAKEN",
                "Username or email already exists",
            ) from exc
        link_ids: list[UUID] = list(client_ids or [])
        if client_id and client_id not in link_ids:
            link_ids.insert(0, client_id)
        has_client = False
        for i, cid in enumerate(link_ids):
            if not self._users.client_exists(cid):
                raise AdminError("CLIENT_NOT_FOUND", f"Client not found: {cid}")
            self._ensure_client_available_for_user(cid, user_id)
            self._users.link_client(
                user_id,
                cid,
                is_default=(i == 0),
                role_in_client=client_role or "buyer",
                granted_by=actor_id,
            )
            has_client = True
        code_plain: str | None = None
        if issue_code and is_approved and has_client:
            code_plain = self._access.issue_code(
                user_id, purpose="first_access", created_by=actor_id
            )
        self._audit.log(
            actor_id,
            "user_created",
            user_id,
            {"username": uname, "issued_code": bool(code_plain)},
        )
        self._db.commit()
        out = self.get_user(user_id) or {}
        if code_plain:
            out["issued_access_code"] = code_plain
            out["issued_invite_url"] = build_invite_url("first_access", code_plain)
        return out

    def update_user(
        self,
        user_id: UUID,
        *,
        full_name: str | None = None,
        email: str | None = None,
        phone: str | None = None,
        is_approved: bool | None = None,
        actor_id: UUID,
    ) -> dict:
        if not self._users.get_user_detail(user_id):
            raise AdminError("USER_NOT_FOUND", "User not found")
        try:
            self._users.update_user(
                user_id,
                full_name=full_name,
                email=email,
                phone=phone,
                is_approved=is_approved,
            )
        except IntegrityError as exc:
            raise AdminError("VALIDATION_ERROR", "Email already in use") from exc
        self._audit.log(actor_id, "user_updated", user_id, {})
        self._db.commit()
        return self.get_user(user_id) or {}

    def link_client(
        self,
        user_id: UUID,
        client_id: UUID,
        *,
        is_default: bool,
        role_in_client: str,
        actor_id: UUID,
    ) -> dict:
        if not self._users.get_user_detail(user_id):
            raise AdminError("USER_NOT_FOUND", "User not found")
        if not self._users.client_exists(client_id):
            raise AdminError("CLIENT_NOT_FOUND", "Client not found")
        self._ensure_client_available_for_user(client_id, user_id)
        self._users.link_client(
            user_id,
            client_id,
            is_default=is_default,
            role_in_client=role_in_client or "buyer",
            granted_by=actor_id,
        )
        self._audit.log(
            actor_id,
            "client_linked",
            user_id,
            {"client_id": str(client_id)},
        )
        self._db.commit()
        return self.get_user(user_id) or {}

    def unlink_client(self, user_id: UUID, client_id: UUID, actor_id: UUID) -> dict:
        if not self._users.unlink_client(user_id, client_id):
            raise AdminError("NOT_FOUND", "Client link not found")
        self._audit.log(
            actor_id,
            "client_unlinked",
            user_id,
            {"client_id": str(client_id)},
        )
        self._db.commit()
        return self.get_user(user_id) or {}

    def issue_access_code(
        self,
        user_id: UUID,
        *,
        purpose: str,
        actor_id: UUID,
    ) -> str:
        try:
            code = self._access.issue_code(
                user_id, purpose=purpose, created_by=actor_id
            )
        except AccessCodeError as exc:
            raise AdminError(exc.subcode, exc.message) from exc
        self._audit.log(
            actor_id,
            "code_issued",
            user_id,
            {"purpose": purpose, "code_prefix": code[:8]},
        )
        self._db.commit()
        return code

    def reset_password(self, user_id: UUID, actor_id: UUID) -> str:
        if not self._users.get_user_detail(user_id):
            raise AdminError("USER_NOT_FOUND", "User not found")
        placeholder = hash_password(secrets.token_urlsafe(32))
        self._users.clear_password_for_reset(user_id, placeholder)
        self._refresh.revoke_all_for_user(user_id)
        UsersRepository(self._db).bump_session_version(user_id)
        try:
            code = self._access.issue_code(
                user_id, purpose="password_reset", created_by=actor_id
            )
        except AccessCodeError as exc:
            raise AdminError(exc.subcode, exc.message) from exc
        self._audit.log(actor_id, "password_reset_by_staff", user_id, {})
        self._db.commit()
        return code

    def list_templates(self) -> list[dict]:
        return self._templates.list_all()

    def preview_message(
        self,
        template_id: str,
        user_id: UUID,
        *,
        access_code: str | None = None,
        actor_name: str | None = None,
    ) -> str:
        tpl = self._templates.get(template_id)
        if not tpl:
            raise AdminError("NOT_FOUND", "Template not found")
        user = self._users.get_user_detail(user_id)
        if not user:
            raise AdminError("USER_NOT_FOUND", "User not found")
        clients = self._users.list_client_links(user_id)
        managers = self._managers.list_manager_links(user_id)
        invite = self._invites.get_active_for_user(user_id)
        settings = get_settings()
        site = getattr(settings, "site_public_url", "http://127.0.0.1:3000").rstrip(
            "/"
        )
        purpose = (invite or {}).get("purpose") or template_id
        if template_id == "password_reset":
            purpose = "password_reset"
        elif template_id == "first_access":
            purpose = "first_access"
        code = access_code or "SVFA-XXXX-XXXX"
        invite_url = build_invite_url(purpose, code)
        welcome_url = invite_url
        expires = ""
        if invite and invite.get("expires_at"):
            exp = invite["expires_at"]
            if isinstance(exp, datetime):
                expires = exp.astimezone(UTC).strftime("%d.%m.%Y")
        default_client = next((c for c in clients if c.get("is_default")), None)
        if not default_client and clients:
            default_client = clients[0]
        default_manager = next((m for m in managers if m.get("is_default")), None)
        if not default_manager and managers:
            default_manager = managers[0]
        vars_map = {
            "site_name": "SVA Flora Group",
            "login_url": f"{site}/login",
            "welcome_url": welcome_url,
            "invite_url": invite_url,
            "username": user.get("username") or "",
            "access_code": code,
            "code_expires": expires or f"{INVITE_TTL_DAYS} дней",
            "client_name": (default_client or {}).get("name") or "",
            "clients_list": format_clients_list(clients),
            "manager_name": (default_manager or {}).get("full_name")
            or actor_name
            or "Менеджер SVA",
            "manager_phone": (default_manager or {}).get("phone")
            or "+7 (___) ___-__-__",
        }
        body = tpl["body"]
        for key, val in vars_map.items():
            body = body.replace(f"{{{{{key}}}}}", str(val))
        return body

    def audit_sync_1c_clients(
        self,
        *,
        actor_id: UUID,
        file_name: str,
        inserted: int,
        updated: int,
        total: int,
    ) -> None:
        self._audit.log(
            actor_id,
            "sync.1c.clients",
            meta={
                "file_name": file_name,
                "inserted": inserted,
                "updated": updated,
                "total": total,
                "label": f"Контрагенты из 1С ({file_name})",
            },
        )
        self._db.commit()

    def audit_sync_1c_transit(
        self,
        *,
        actor_id: UUID,
        file_name: str,
        inserted: int,
        updated: int,
        skipped: int,
        total: int,
    ) -> None:
        self._audit.log(
            actor_id,
            "sync.1c.transit",
            meta={
                "file_name": file_name,
                "inserted": inserted,
                "updated": updated,
                "skipped": skipped,
                "total": total,
                "label": f"Поставки в пути из 1С ({file_name})",
            },
        )
        self._db.commit()

    def audit_sync_1c_catalog(
        self,
        *,
        actor_id: UUID,
        file_name: str,
        inserted: int,
        updated: int,
        total: int,
        prices_applied: int,
        stocks_applied: int,
        characteristics_applied: int,
    ) -> None:
        self._audit.log(
            actor_id,
            "content.sync.1c.catalog",
            meta={
                "file_name": file_name,
                "products_inserted": inserted,
                "products_updated": updated,
                "products_total": total,
                "prices_applied": prices_applied,
                "stocks_applied": stocks_applied,
                "characteristics_applied": characteristics_applied,
                "label": file_name,
            },
        )
        self._db.commit()

    def _ensure_client_available_for_user(
        self, client_id: UUID, user_id: UUID
    ) -> None:
        other = self._users.other_b2b_user_on_client(
            client_id, except_user_id=user_id
        )
        if other:
            raise AdminError(
                "CLIENT_ALREADY_LINKED",
                f"Юрлицо уже привязано к логину «{other['username']}». "
                "Один контрагент — один B2B-пользователь; у одного человека "
                "можно несколько юрлиц.",
            )


class AdminError(Exception):
    def __init__(self, subcode: str, message: str) -> None:
        self.subcode = subcode
        self.message = message
        super().__init__(message)
