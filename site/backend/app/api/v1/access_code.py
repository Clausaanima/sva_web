from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.exceptions import ApiException
from app.core.database import get_admin_db
from app.schemas.access_code import (
    AccessCodeActivateRequest,
    AccessCodeActivateResponse,
    AccessCodePreviewClient,
    AccessCodePreviewRequest,
    AccessCodePreviewResponse,
)
from app.services.access_code_service import AccessCodeError, AccessCodeService

router = APIRouter(prefix="/auth/access-code", tags=["AccessCode"])


def _map_error(exc: AccessCodeError) -> ApiException:
    status = 400
    if exc.subcode in ("USER_NOT_APPROVED", "CLIENT_LINK_REQUIRED"):
        status = 403
    return ApiException(status, "ACCESS_CODE_ERROR", exc.message, subcode=exc.subcode)


@router.post("/preview", response_model=AccessCodePreviewResponse)
def preview(
    body: AccessCodePreviewRequest,
    db: Session = Depends(get_admin_db),
) -> AccessCodePreviewResponse:
    try:
        result = AccessCodeService(db).preview(body.code)
        clients = [
            AccessCodePreviewClient.model_validate(row)
            for row in result.get("clients", [])
        ]
        return AccessCodePreviewResponse(
            ok=result.get("ok", True),
            username=result["username"],
            full_name=result.get("full_name"),
            purpose=result.get("purpose") or "first_access",
            clients=clients,
            expires_at=result.get("expires_at"),
        )
    except AccessCodeError as exc:
        raise _map_error(exc) from exc


@router.post("/activate", response_model=AccessCodeActivateResponse)
def activate(
    body: AccessCodeActivateRequest,
    db: Session = Depends(get_admin_db),
) -> AccessCodeActivateResponse:
    try:
        access, refresh = AccessCodeService(db).activate(body.code, body.password)
        return AccessCodeActivateResponse(
            access_token=access,
            refresh_token=refresh,
        )
    except AccessCodeError as exc:
        raise _map_error(exc) from exc
