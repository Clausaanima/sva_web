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
def _reset_login_rate_limiter() -> None:
    """Phase 11.12 rate limit is in-process; isolate login attempts per test."""
    from app.core.rate_limit import login_rate_limiter

    login_rate_limiter._hits.clear()
    yield
    login_rate_limiter._hits.clear()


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
        "test_openapi_matches_contract",
        "test_admin_content_contract",
        "test_product_image_storage",
        "test_order_status_policy",
        "test_metrics_returns_prometheus_text",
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
