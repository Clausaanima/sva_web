from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.cache.redis import CACHE_TTL_FAQ_SEC, cached_read
from app.core.cache_headers import CACHE_FAQ, build_cached_json_response
from app.core.database import get_admin_db
from app.repositories.faq import FaqRepository
from app.schemas.faq import FaqCategoryOut, FaqItemOut, FaqListOut

router = APIRouter(prefix="/faq", tags=["FAQ"])


def _build_faq_payload(db: Session) -> dict:
    rows = FaqRepository(db).list_active()
    by_category: dict[str, list[FaqItemOut]] = {}
    for row in rows:
        cat = row["category"]
        by_category.setdefault(cat, []).append(
            FaqItemOut(
                id=row["id"],
                question=row["question"],
                answer=row["answer"],
            ),
        )

    categories = [
        FaqCategoryOut(
            id=cat_id,
            title=FaqRepository.category_title(cat_id),
            items=items,
        )
        for cat_id, items in sorted(
            by_category.items(),
            key=lambda pair: FaqRepository.category_sort_key(pair[0]),
        )
    ]
    return FaqListOut(categories=categories).model_dump(mode="json")


@router.get("")
def list_faq(
    request: Request,
    db: Session = Depends(get_admin_db),
):
    cached = cached_read("faq:all", CACHE_TTL_FAQ_SEC, lambda: _build_faq_payload(db))
    return build_cached_json_response(
        request,
        cached.value,
        CACHE_FAQ,
        with_etag=True,
        x_cache=cached.status,
    )
