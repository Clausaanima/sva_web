"""Contract tests for admin content OpenAPI (phase 13.1)."""
from __future__ import annotations

import yaml

from app.core.config import get_settings
from app.tests.test_health import client


def test_openapi_includes_admin_content_paths():
    response = client.get("/openapi.json")
    assert response.status_code == 200
    paths = response.json()["paths"]
    assert "/api/v1/admin/content/overview" in paths
    assert "/api/v1/admin/content/products" in paths
    assert "/api/v1/admin/content/products/{product_id}/images" in paths
    assert "/api/v1/admin/content/categories" in paths
    assert "/api/v1/admin/content/faq" in paths
    assert "/api/v1/admin/content/banners" in paths
    assert "/api/v1/admin/content/home-stock" in paths
    assert "/api/v1/admin/content/seasonality" in paths
    assert "/api/v1/banners" in paths
    assert "/api/v1/home-stock" in paths
    assert "/api/v1/seasonality" in paths
    tags = response.json()["tags"]
    tag_names = [t["name"] if isinstance(t, dict) else t for t in tags]
    assert "AdminContent" in tag_names


def test_contract_yaml_parses_admin_content_schemas():
    raw = get_settings().openapi_path.read_text(encoding="utf-8")
    doc = yaml.safe_load(raw)
    names = doc["components"]["schemas"]
    for key in (
        "AdminContentOverview",
        "AdminProductDetail",
        "AdminProductCreate",
        "AdminProductUpdate",
        "AdminProductImage",
        "AdminCategory",
        "AdminFaqItem",
        "AdminBanner",
        "AdminHomeStockCard",
        "AdminSeasonalityPost",
        "HomeBannerList",
        "HomeStockCardList",
        "SeasonalityPostList",
    ):
        assert key in names, f"missing schema {key}"
