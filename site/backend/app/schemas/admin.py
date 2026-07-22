from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field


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


class AdminManagerLinkOut(BaseModel):
    id: UUID
    external_id_1c: str | None = None
    full_name: str
    phone: str | None = None
    email: str | None = None
    social_link: str | None = None
    is_default: bool = False


class AdminManagerListItem(BaseModel):
    id: UUID
    external_id_1c: str | None = None
    full_name: str
    phone: str | None = None
    email: str | None = None
    social_link: str | None = None
    is_active: bool = True
    user_count: int = 0
    linked_usernames: str | None = None
    linked_user_id: UUID | None = None


class AdminManagerOut(BaseModel):
    id: UUID
    external_id_1c: str | None = None
    full_name: str
    phone: str | None = None
    email: str | None = None
    social_link: str | None = None
    is_active: bool = True


class CreateAdminManagerRequest(BaseModel):
    full_name: str = Field(min_length=1, max_length=255)
    phone: str | None = Field(default=None, max_length=50)
    email: EmailStr | None = None
    social_link: str | None = Field(default=None, max_length=500)
    external_id_1c: str | None = Field(default=None, max_length=128)
    is_active: bool = True


class UpdateAdminManagerRequest(BaseModel):
    full_name: str | None = Field(default=None, max_length=255)
    phone: str | None = Field(default=None, max_length=50)
    email: EmailStr | None = None
    social_link: str | None = Field(default=None, max_length=500)
    external_id_1c: str | None = Field(default=None, max_length=128)
    is_active: bool | None = None


class LinkManagerRequest(BaseModel):
    manager_id: UUID
    is_default: bool = True


class ManagerSearchItem(BaseModel):
    id: UUID
    full_name: str
    phone: str | None = None
    email: str | None = None


class AdminUserDetail(BaseModel):
    id: UUID
    username: str
    full_name: str | None = None
    email: str | None = None
    phone: str | None = None
    is_approved: bool
    password_set_at: datetime | None = None
    clients: list[AdminClientLinkOut] = Field(default_factory=list)
    managers: list[AdminManagerLinkOut] = Field(default_factory=list)
    active_invite: dict | None = None
    audit: list[dict] = Field(default_factory=list)
    issued_access_code: str | None = None
    issued_invite_url: str | None = None


class CreateAdminUserRequest(BaseModel):
    username: str
    full_name: str | None = None
    email: EmailStr | None = None
    phone: str | None = None
    is_approved: bool = False
    client_id: UUID | None = None
    client_ids: list[UUID] = Field(default_factory=list)
    client_role: str = "buyer"
    issue_code: bool = True


class UpdateAdminUserRequest(BaseModel):
    full_name: str | None = None
    email: EmailStr | None = None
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
    invite_url: str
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
    linked_user_id: UUID | None = None


class AdminOverview(BaseModel):
    users_total: int
    users_pending_activation: int
    clients_total: int
    clients_unlinked: int
    managers_total: int
    managers_unlinked: int


class MessageTemplateOut(BaseModel):
    id: str
    title: str


class Admin1cClientsSample(BaseModel):
    external_id_1c: str
    name: str
    inn: str | None = None
    client_type: str | None = None


class Admin1cClientsPreview(BaseModel):
    sync_type: str
    file_name: str
    clients_total: int = Field(ge=0)
    errors: list[str] = Field(default_factory=list)
    sample: list[Admin1cClientsSample] = Field(default_factory=list)


class Admin1cClientsImportResult(BaseModel):
    sync_type: str
    file_name: str
    clients_total: int = Field(ge=0)
    inserted: int = Field(ge=0)
    updated: int = Field(ge=0)
    errors: list[str] = Field(default_factory=list)


class Admin1cTransitSample(BaseModel):
    external_id_1c: str
    product_external_id_1c: str
    characteristic_external_id_1c: str | None = None
    expected_arrival_date: str
    transit_quantity: int
    product_name: str | None = None
    characteristic_name: str | None = None


class Admin1cTransitSkuReport(BaseModel):
    matched: int = Field(default=0, ge=0)
    to_create: int = Field(default=0, ge=0)
    unresolved: int = Field(default=0, ge=0)
    messages: list[str] = Field(default_factory=list)


class Admin1cTransitPreview(BaseModel):
    sync_type: str
    file_name: str
    product_transits_total: int = Field(ge=0)
    errors: list[str] = Field(default_factory=list)
    sample: list[Admin1cTransitSample] = Field(default_factory=list)
    sku_report: Admin1cTransitSkuReport | None = None


class Admin1cTransitImportResult(BaseModel):
    sync_type: str
    file_name: str
    product_transits_total: int = Field(ge=0)
    inserted: int = Field(ge=0)
    updated: int = Field(ge=0)
    skipped: int = Field(ge=0)
    deactivated: int = Field(default=0, ge=0)
    errors: list[str] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
