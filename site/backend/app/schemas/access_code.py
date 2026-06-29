from pydantic import BaseModel, Field


class AccessCodePreviewRequest(BaseModel):
    code: str


class AccessCodePreviewResponse(BaseModel):
    ok: bool = True
    username: str


class AccessCodeActivateRequest(BaseModel):
    code: str
    password: str = Field(min_length=10, max_length=128)


class AccessCodeActivateResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "Bearer"
