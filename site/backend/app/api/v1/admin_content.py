from fastapi import APIRouter

from app.api.v1.admin_content_banners import router as banners_router
from app.api.v1.admin_content_categories import router as categories_router
from app.api.v1.admin_content_faq import router as faq_router
from app.api.v1.admin_content_home_stock import router as home_stock_router
from app.api.v1.admin_content_products import router as products_router
from app.api.v1.admin_content_seasonality import router as seasonality_router
from app.api.v1.admin_content_shell import router as shell_router
from app.api.v1.admin_content_supply_schedule import router as supply_schedule_router
from app.api.v1.admin_content_sync import router as sync_router

router = APIRouter(prefix="/admin/content", tags=["AdminContent"])
router.include_router(shell_router)
router.include_router(faq_router)
router.include_router(banners_router)
router.include_router(home_stock_router)
router.include_router(categories_router)
router.include_router(seasonality_router)
router.include_router(supply_schedule_router)
router.include_router(products_router)
router.include_router(sync_router)
