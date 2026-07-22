from typing import Literal
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field


class LoginRequest(BaseModel):
    username: str
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str


class LogoutRequest(BaseModel):
    refresh_token: str | None = None
    access_token: str | None = None


class AuthTokens(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "Bearer"


class UserProfile(BaseModel):
    user_id: UUID
    username: str | None = None
    full_name: str | None = None
    email: str | None = None
    phone: str | None = None
    is_approved: bool = False
    is_staff: bool = False
    admin_role: Literal["full", "codes_only", "platform"] | None = None
    needs_password_setup: bool = False
    roles: list[str] = Field(default_factory=list)
    default_delivery_address: str | None = None
    default_client_id: UUID | None = None


class UpdateUserProfileRequest(BaseModel):
    full_name: str | None = Field(None, max_length=200)
    email: EmailStr | None = None
    phone: str | None = Field(None, max_length=50)


class ClientOut(BaseModel):
    id: UUID
    external_id_1c: str
    name: str
    delivery_address: str | None = None
    client_type: str | None = None
    inn: str | None = None
    is_default: bool = False
