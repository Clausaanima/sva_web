from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.cache.redis import CACHE_TTL_FAQ_SEC, cached_read
from app.core.cache_headers import CACHE_FAQ, build_cached_json_response
from app.core.database import get_admin_db
from app.schemas.seasonality import (
    SeasonalityFlowerLinkOut,
    SeasonalityPostListOut,
    SeasonalityPostOut,
)
from app.services.admin_content_service import AdminContentService

router = APIRouter(prefix="/seasonality", tags=["Seasonality"])


def _build_seasonality_payload(db: Session) -> dict:
    rows = AdminContentService(db).list_seasonality_posts_public()
    items = [
        SeasonalityPostOut(
            id=row["id"],
            title=row["title"],
            excerpt=row.get("excerpt"),
            body=row.get("body"),
            image_url=row["image_url"],
            flower_links=[
                SeasonalityFlowerLinkOut.model_validate(link)
                for link in row.get("flower_links") or []
            ],
            sort_order=int(row.get("sort_order") or 0),
        )
        for row in rows
    ]
    return SeasonalityPostListOut(items=items).model_dump(mode="json")


@router.get("")
def list_seasonality_posts(
    request: Request,
    db: Session = Depends(get_admin_db),
):
    cached = cached_read(
        "seasonality:active",
        CACHE_TTL_FAQ_SEC,
        lambda: _build_seasonality_payload(db),
    )
    return build_cached_json_response(
        request,
        cached.value,
        CACHE_FAQ,
        with_etag=True,
        x_cache=cached.status,
    )
