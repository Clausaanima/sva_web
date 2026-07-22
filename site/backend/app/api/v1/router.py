from fastapi import APIRouter

from app.api.v1 import (
    access_code,
    admin,
    admin_content,
    admin_platform,
    auth,
    banners,
    cart,
    catalog,
    catalog_meta,
    company_meta,
    faq,
    home_stock,
    orders,
    seasonality,
    site_meta,
    sync,
    users,
)

api_v1_router = APIRouter()
api_v1_router.include_router(auth.router)
api_v1_router.include_router(access_code.router)
api_v1_router.include_router(admin.router)
api_v1_router.include_router(admin_platform.router)
api_v1_router.include_router(admin_content.router)
api_v1_router.include_router(banners.router)
api_v1_router.include_router(home_stock.router)
api_v1_router.include_router(seasonality.router)
api_v1_router.include_router(faq.router)
api_v1_router.include_router(company_meta.router)
api_v1_router.include_router(site_meta.router)
api_v1_router.include_router(catalog_meta.router)
api_v1_router.include_router(catalog.router)
api_v1_router.include_router(cart.router)
api_v1_router.include_router(orders.router)
api_v1_router.include_router(sync.router)
api_v1_router.include_router(users.router)
