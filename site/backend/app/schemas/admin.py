from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class AdminUserListItem(BaseModel):
    id: UUID
    username: str
    full_name: str | None = None
    email: str | None = None
    is_approved: bool
    password_set_at: datetime | None = None
    default_client_name: str | None = None
    active_code_expires_at: datetime | None = None
    client_count: int = 0
    clients_summary: str | None = None


class AdminClientLinkOut(BaseModel):
    id: UUID
    external_id_1c: str
    name: str
    inn: str | None = None
    is_default: bool = False
    role_in_client: str | None = None


class AdminUserDetail(BaseModel):
    id: UUID
    username: str
    full_name: str | None = None
    email: str | None = None
    phone: str | None = None
    is_approved: bool
    password_set_at: datetime | None = None
    clients: list[AdminClientLinkOut] = Field(default_factory=list)
    active_invite: dict | None = None
    audit: list[dict] = Field(default_factory=list)
    issued_access_code: str | None = None


class CreateAdminUserRequest(BaseModel):
    username: str
    full_name: str | None = None
    email: str | None = None
    phone: str | None = None
    is_approved: bool = False
    client_id: UUID | None = None
    client_ids: list[UUID] = Field(default_factory=list)
    client_role: str = "buyer"
    issue_code: bool = True


class UpdateAdminUserRequest(BaseModel):
    full_name: str | None = None
    email: str | None = None
    phone: str | None = None
    is_approved: bool | None = None


class LinkClientRequest(BaseModel):
    client_id: UUID
    is_default: bool = True
    role_in_client: str = "buyer"


class IssueAccessCodeRequest(BaseModel):
    purpose: str = Field(
        default="first_access",
        pattern="^(first_access|password_reset|access_code_reissue)$",
    )


class IssueAccessCodeResponse(BaseModel):
    access_code: str
    expires_in_days: int = 7


class MessagePreviewRequest(BaseModel):
    template_id: str
    user_id: UUID
    access_code: str | None = None


class MessagePreviewResponse(BaseModel):
    text: str


class ClientSearchItem(BaseModel):
    id: UUID
    external_id_1c: str
    name: str
    inn: str | None = None
    client_type: str | None = None


class AdminClientListItem(BaseModel):
    id: UUID
    external_id_1c: str
    name: str
    inn: str | None = None
    client_type: str | None = None
    user_count: int = 0
    linked_usernames: str | None = None


class AdminOverview(BaseModel):
    users_total: int
    users_pending_activation: int
    clients_total: int
    clients_unlinked: int


class MessageTemplateOut(BaseModel):
    id: str
    title: str
