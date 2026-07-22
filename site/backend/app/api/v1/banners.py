from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.cache.redis import CACHE_TTL_FAQ_SEC, cached_read
from app.core.cache_headers import CACHE_FAQ, build_cached_json_response
from app.core.database import get_admin_db
from app.schemas.banners import HomeBannerListOut, HomeBannerOut
from app.services.admin_cms.banners_service import AdminBannerService

router = APIRouter(prefix="/banners", tags=["Banners"])


def _build_banners_payload(db: Session) -> dict:
    rows = AdminBannerService(db).list_banners_public()
    items = [HomeBannerOut.model_validate(row) for row in rows]
    return HomeBannerListOut(items=items).model_dump(mode="json")


@router.get("")
def list_home_banners(
    request: Request,
    db: Session = Depends(get_admin_db),
):
    cached = cached_read(
        "banners:active",
        CACHE_TTL_FAQ_SEC,
        lambda: _build_banners_payload(db),
    )
    return build_cached_json_response(
        request,
        cached.value,
        CACHE_FAQ,
        with_etag=True,
        x_cache=cached.status,
    )
