from __future__ import annotations

import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

import jwt
from jwt.exceptions import InvalidTokenError

from app.core.config import get_settings

TOKEN_TYPE_ACCESS = "access"
TOKEN_TYPE_REFRESH = "refresh"


@dataclass(frozen=True)
class TokenPayload:
    sub: str
    typ: str
    jti: str
    exp: int
    session_version: int = 0


def _now() -> datetime:
    return datetime.now(UTC)


def create_access_token(user_id: uuid.UUID, *, session_version: int = 0) -> str:
    settings = get_settings()
    exp = _now() + timedelta(minutes=settings.jwt_access_expire_minutes)
    payload = {
        "sub": str(user_id),
        "typ": TOKEN_TYPE_ACCESS,
        "jti": str(uuid.uuid4()),
        "sv": int(session_version),
        "exp": exp,
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def create_refresh_token(user_id: uuid.UUID) -> tuple[str, uuid.UUID, datetime]:
    settings = get_settings()
    jti = uuid.uuid4()
    exp_dt = _now() + timedelta(days=settings.jwt_refresh_expire_days)
    payload = {
        "sub": str(user_id),
        "typ": TOKEN_TYPE_REFRESH,
        "jti": str(jti),
        "exp": exp_dt,
    }
    token = jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)
    return token, jti, exp_dt


def decode_token(token: str) -> TokenPayload:
    settings = get_settings()
    try:
        data = jwt.decode(
            token,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
    except InvalidTokenError as exc:
        raise ValueError("invalid_token") from exc
    return TokenPayload(
        sub=data["sub"],
        typ=data["typ"],
        jti=data["jti"],
        exp=int(data["exp"]),
        session_version=int(data.get("sv", 0)),
    )
