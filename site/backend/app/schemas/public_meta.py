from pydantic import BaseModel, Field


class ManagerContactPublic(BaseModel):
    full_name: str
    phone: str | None = None
    email: str | None = None


class ManagersPublicOut(BaseModel):
    items: list[ManagerContactPublic] = Field(default_factory=list)
