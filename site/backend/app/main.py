from pathlib import Path

import yaml
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app import __version__
from app.api.exception_handlers import register_exception_handlers
from app.api.health import router as health_router
from app.api.v1.router import api_v1_router
from app.core.config import get_settings
from app.observability.http_metrics import HttpMetricsMiddleware
from app.observability.request_id import RequestIdMiddleware


def _load_contract_openapi() -> dict:
    path: Path = get_settings().openapi_path
    if not path.is_file():
        msg = f"OpenAPI contract not found: {path}"
        raise FileNotFoundError(msg)
    with path.open(encoding="utf-8") as f:
        schema = yaml.safe_load(f)
    schema.setdefault("info", {})["version"] = __version__
    return schema


def create_app() -> FastAPI:
    settings = get_settings()
    hide_docs = settings.is_production
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        docs_url=None if hide_docs else "/docs",
        redoc_url=None if hide_docs else "/redoc",
        openapi_url=None if hide_docs else "/openapi.json",
    )

    app.add_middleware(HttpMetricsMiddleware)
    app.add_middleware(RequestIdMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        # Явный список заголовков, которые реально шлёт фронт/EPF (H3-3).
        allow_headers=[
            "Content-Type",
            "Authorization",
            "X-Request-ID",
            "Idempotency-Key",
            "X-Api-Version",
            "X-SVA-API-Password",
            "X-SVA-Auth-Retry",
        ],
        expose_headers=["X-Request-ID"],
    )

    app.include_router(health_router)
    app.include_router(api_v1_router, prefix=settings.api_prefix)

    catalog_media = (
        Path(__file__).resolve().parents[2] / "frontend" / "public" / "catalog"
    )
    if catalog_media.is_dir():
        app.mount(
            "/media/catalog",
            StaticFiles(directory=catalog_media),
            name="catalog-media",
        )

    register_exception_handlers(app)

    def openapi() -> dict:
        return _load_contract_openapi()

    app.openapi = openapi  # type: ignore[method-assign]

    return app


app = create_app()
