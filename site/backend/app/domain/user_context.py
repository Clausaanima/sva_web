from dataclasses import dataclass, field
from uuid import UUID


@dataclass
class CurrentUser:
    id: UUID
    username: str
    full_name: str | None
    is_approved: bool
    is_staff: bool = False
    password_set_at: object | None = None
    roles: list[str] = field(default_factory=list)
    client_ids: list[UUID] = field(default_factory=list)
