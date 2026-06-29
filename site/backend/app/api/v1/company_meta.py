"""Публичные метрики компании для лендинга / главной."""
from __future__ import annotations

from fastapi import APIRouter, Depends, Request
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.cache.redis import CACHE_TTL_COMPANY_STATS_SEC, cached_read
from app.core.cache_headers import CACHE_COMPANY_STATS, build_cached_json_response
from app.core.database import get_db
from app.repositories.company_stats import CompanyStatsRepository
from app.schemas.company_stats import CompanyStatsOut
from app.schemas.public_meta import ManagerContactPublic, ManagersPublicOut

router = APIRouter(prefix="/meta/company", tags=["Company"])


def _build_company_stats_payload(db: Session) -> dict:
    raw = CompanyStatsRepository(db).get_snapshot()
    return CompanyStatsOut(
        products_in_stock=int(raw.get("products_in_stock") or 0),
        products_in_transit=int(raw.get("products_in_transit") or 0),
        categories_count=int(raw.get("categories_count") or 0),
        countries_count=int(raw.get("countries_count") or 0),
        suppliers_count=int(raw.get("suppliers_count") or 0),
        sku_positions_in_stock=int(raw.get("sku_positions_in_stock") or 0),
    ).model_dump(mode="json")


@router.get("/stats")
def company_stats(request: Request, db: Session = Depends(get_db)):
    cached = cached_read(
        "company:stats",
        CACHE_TTL_COMPANY_STATS_SEC,
        lambda: _build_company_stats_payload(db),
    )
    return build_cached_json_response(
        request,
        cached.value,
        CACHE_COMPANY_STATS,
        with_etag=True,
        x_cache=cached.status,
    )


@router.get("/managers", response_model=ManagersPublicOut)
def public_managers(db: Session = Depends(get_db)) -> ManagersPublicOut:
    """Контакты менеджеров для сброса пароля / заявок (без авторизации)."""
    rows = db.execute(
        text(
            """
            SELECT full_name, phone, email
            FROM managers
            WHERE is_active
              AND COALESCE(TRIM(full_name), '') <> ''
            ORDER BY full_name
            """
        ),
    ).mappings().all()
    items = [
        ManagerContactPublic(
            full_name=str(r["full_name"]),
            phone=r.get("phone"),
            email=r.get("email"),
        )
        for r in rows
    ]
    return ManagersPublicOut(items=items)
