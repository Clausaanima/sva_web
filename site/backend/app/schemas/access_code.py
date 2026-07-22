from datetime import datetime

from pydantic import BaseModel, Field


class AccessCodePreviewClient(BaseModel):
    name: str
    inn: str | None = None
    client_type: str | None = None
    is_default: bool = False


class AccessCodePreviewRequest(BaseModel):
    code: str


class AccessCodePreviewResponse(BaseModel):
    ok: bool = True
    username: str
    full_name: str | None = None
    purpose: str = Field(
        description="first_access | password_reset | access_code_reissue",
    )
    clients: list[AccessCodePreviewClient] = Field(default_factory=list)
    expires_at: datetime | None = None


class AccessCodeActivateRequest(BaseModel):
    code: str
    password: str = Field(min_length=10, max_length=128)


class AccessCodeActivateResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "Bearer"
