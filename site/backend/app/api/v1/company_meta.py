"""Публичные метрики компании для лендинга / главной."""
from __future__ import annotations

from fastapi import APIRouter, Depends, Request

from app.api.dependencies.company_meta import get_company_meta_service
from app.cache.redis import CACHE_TTL_COMPANY_STATS_SEC, cached_read
from app.core.cache_headers import CACHE_COMPANY_STATS, build_cached_json_response
from app.schemas.public_meta import ManagersPublicOut
from app.services.company_meta_service import CompanyMetaService

router = APIRouter(prefix="/meta/company", tags=["Company"])


@router.get("/stats")
def company_stats(
    request: Request,
    svc: CompanyMetaService = Depends(get_company_meta_service),
):
    cached = cached_read(
        "company:stats",
        CACHE_TTL_COMPANY_STATS_SEC,
        svc.stats_payload,
    )
    return build_cached_json_response(
        request,
        cached.value,
        CACHE_COMPANY_STATS,
        with_etag=True,
        x_cache=cached.status,
    )


@router.get("/managers", response_model=ManagersPublicOut)
def public_managers(
    svc: CompanyMetaService = Depends(get_company_meta_service),
) -> ManagersPublicOut:
    """Контакты менеджеров для сброса пароля / заявок (без авторизации)."""
    return svc.list_public_managers()
