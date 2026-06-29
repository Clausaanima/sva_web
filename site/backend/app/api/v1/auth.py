from fastapi import APIRouter, Depends, Request

from app.api.dependencies.auth import get_auth_service
from app.api.dependencies.rate_limit import enforce_login_rate_limit
from app.api.exceptions import ApiException
from app.schemas.auth import AuthTokens, LoginRequest, LogoutRequest, RefreshRequest
from app.services.auth_service import AuthError, AuthService

router = APIRouter(prefix="/auth", tags=["Auth"])


def _tokens(access: str, refresh: str) -> AuthTokens:
    return AuthTokens(access_token=access, refresh_token=refresh, token_type="Bearer")


@router.post("/login", response_model=AuthTokens)
def login(
    request: Request,
    body: LoginRequest,
    auth: AuthService = Depends(get_auth_service),
) -> AuthTokens:
    enforce_login_rate_limit(request)
    try:
        access, refresh = auth.login(body.username, body.password)
        return _tokens(access, refresh)
    except AuthError as exc:
        raise ApiException(
            401, exc.code, exc.message, subcode=exc.subcode
        ) from exc


@router.post("/refresh", response_model=AuthTokens)
def refresh(
    body: RefreshRequest,
    auth: AuthService = Depends(get_auth_service),
) -> AuthTokens:
    try:
        access, new_refresh = auth.refresh(body.refresh_token)
        return _tokens(access, new_refresh)
    except AuthError as exc:
        raise ApiException(
            401, exc.code, exc.message, subcode=exc.subcode
        ) from exc


@router.post("/logout", status_code=204)
def logout(
    body: LogoutRequest,
    auth: AuthService = Depends(get_auth_service),
) -> None:
    if not body.refresh_token and not body.access_token:
        return
    auth.logout(refresh_token=body.refresh_token, access_token=body.access_token)
