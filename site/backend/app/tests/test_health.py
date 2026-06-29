from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_returns_200():
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] in ("ok", "degraded")
    assert "database" in body
    assert body["version"] == "1.0.0"
    assert response.headers.get("X-Request-ID")


def test_metrics_returns_prometheus_text():
    response = client.get("/metrics")
    assert response.status_code == 200
    assert "text/plain" in response.headers.get("content-type", "")
    assert "sva_http_requests_total" in response.text


def test_openapi_matches_contract():
    response = client.get("/openapi.json")
    assert response.status_code == 200
    schema = response.json()
    assert schema["openapi"] == "3.0.3"
    assert schema["info"]["title"] == "SVA Web API"
    assert "/api/v1/auth/login" in schema["paths"]
    assert schema["info"].get("x-contract-freeze", {}).get("status") == "approved"
