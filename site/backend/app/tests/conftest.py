"""Общие фикстуры и политика прогона тестов в CI."""
from __future__ import annotations

import os
import uuid

import pytest
from fastapi.testclient import TestClient

from app.main import app

DEMO_USERNAME = "demo"
DEMO_PASSWORD = "SvaDemo_2026!"


@pytest.fixture(scope="session")
def api_client() -> TestClient:
    return TestClient(app)


@pytest.fixture(autouse=True)
def _disable_s3_catalog_in_tests(monkeypatch: pytest.MonkeyPatch) -> None:
    """Тесты всегда пишут фото на локальный диск, не в облако."""
    monkeypatch.setenv("S3_CATALOG_ENABLED", "false")


@pytest.fixture(autouse=True)
def _reset_login_rate_limiter() -> None:
    """Isolate rate-limit state between tests (P2-14: HybridRateLimiter)."""
    from app.core.rate_limit import login_rate_limiter

    login_rate_limiter.reset_for_tests()
    yield
    login_rate_limiter.reset_for_tests()


@pytest.fixture
def request_headers() -> dict[str, str]:
    return {"X-Request-ID": str(uuid.uuid4())}


def login(
    client: TestClient,
    headers: dict[str, str],
    *,
    username: str = DEMO_USERNAME,
    password: str = DEMO_PASSWORD,
) -> dict:
    response = client.post(
        "/api/v1/auth/login",
        json={"username": username, "password": password},
        headers=headers,
    )
    assert response.status_code == 200, response.text
    return response.json()


@pytest.fixture
def demo_tokens(api_client: TestClient, request_headers: dict[str, str]) -> dict:
    return login(api_client, request_headers)


def pytest_collection_modifyitems(config, items) -> None:
    """Политика прогона: validate без БД; integration только с SVA_RUN_INTEGRATION=1."""
    skip_all = os.getenv("SVA_SKIP_INTEGRATION") == "1"
    run_integration = os.getenv("SVA_RUN_INTEGRATION") == "1"
    allow_without_db = (
        "test_catalog_search",
        "test_catalog_service",
        "test_catalog_sort",
        "test_cms_product_domain",
        "test_company_meta_service",
        "test_sync_1c_service",
        "test_openapi_matches_contract",
        "test_admin_content_contract",
        "test_admin_cms_services",
        "test_product_image_storage",
        "test_order_status_policy",
        "test_order_rejected_ux",
        "test_order_delivery_address",
        "test_order_changes",
        "test_config_production",
        "test_production_surface",
        "test_metrics_returns_prometheus_text",
        "test_transit_1c_import_service",
        "test_catalog_1c_stock_reconcile",
        "test_catalog_1c_pack_inference",
        "test_sync_http_api",
        "test_access_codes",
        "test_supply_schedule_admin",
        "test_orders_1c_queue_service",
    )

    for item in items:
        if "integration" in item.keywords and not run_integration:
            item.add_marker(
                pytest.mark.skip(reason="integration tests need SVA_RUN_INTEGRATION=1")
            )
            continue
        if skip_all and not any(part in item.nodeid for part in allow_without_db):
            item.add_marker(
                pytest.mark.skip(reason="integration tests skipped (SVA_SKIP_INTEGRATION=1)")
            )
