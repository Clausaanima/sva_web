from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.cache.redis import CACHE_TTL_FAQ_SEC, cached_read
from app.core.cache_headers import CACHE_FAQ, build_cached_json_response
from app.core.database import get_admin_db
from app.schemas.seasonality import (
    SeasonalityFlowerLinkOut,
    SeasonalityPostListOut,
    SeasonalityPostOut,
    SupplyScheduleDayOut,
)
from app.services.admin_cms.seasonality_service import AdminSeasonalityService

router = APIRouter(prefix="/seasonality", tags=["Seasonality"])


def _build_seasonality_payload(db: Session) -> dict:
    service = AdminSeasonalityService(db)
    rows = service.list_seasonality_posts_public()
    schedule_rows = service.list_supply_schedule_days_public()
    items = [
        SeasonalityPostOut(
            id=row["id"],
            title=row["title"],
            excerpt=row.get("excerpt"),
            body=row.get("body"),
            image_url=row["image_url"],
            section=row.get("section") or "season",
            flower_links=[
                SeasonalityFlowerLinkOut.model_validate(link)
                for link in row.get("flower_links") or []
            ],
            sort_order=int(row.get("sort_order") or 0),
            valid_from=row.get("valid_from"),
            valid_to=row.get("valid_to"),
        )
        for row in rows
    ]
    supply_schedule = [
        SupplyScheduleDayOut(
            date=row["date"],
            tags=row.get("tags") or [],
        )
        for row in schedule_rows
    ]
    return SeasonalityPostListOut(
        items=items,
        supply_schedule=supply_schedule,
    ).model_dump(mode="json")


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
