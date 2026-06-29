import uuid

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_list_faq_public():
    r = client.get(
        "/api/v1/faq",
        headers={"X-Request-ID": str(uuid.uuid4())},
    )
    assert r.status_code == 200, r.text
    body = r.json()
    assert "categories" in body
    assert isinstance(body["categories"], list)
