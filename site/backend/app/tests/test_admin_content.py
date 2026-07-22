import uuid

import pytest
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)
_HEADERS = {"X-Request-ID": str(uuid.uuid4())}


def _staff_headers() -> dict:
    r = client.post(
        "/api/v1/auth/login",
        json={"username": "staff", "password": "SvaStaff_2026!"},
        headers=_HEADERS,
    )
    if r.status_code != 200:
        pytest.skip("staff user not seeded")
    token = r.json()["access_token"]
    return {**_HEADERS, "Authorization": f"Bearer {token}"}


def _demo_headers() -> dict:
    r = client.post(
        "/api/v1/auth/login",
        json={"username": "demo", "password": "SvaDemo_2026!"},
        headers=_HEADERS,
    )
    if r.status_code != 200:
        pytest.skip("demo user not seeded")
    token = r.json()["access_token"]
    return {**_HEADERS, "Authorization": f"Bearer {token}"}


def test_content_overview_requires_staff():
    r = client.get("/api/v1/admin/content/overview", headers=_HEADERS)
    assert r.status_code == 401


def test_content_overview_forbidden_for_b2b():
    r = client.get(
        "/api/v1/admin/content/overview",
        headers=_demo_headers(),
    )
    assert r.status_code == 403


def test_content_overview_ok():
    h = _staff_headers()
    r = client.get("/api/v1/admin/content/overview", headers=h)
    assert r.status_code == 200
    body = r.json()
    assert "products_total" in body
    assert "products_without_photo" in body
    assert "faq_inactive_count" in body


def test_list_products_ok():
    h = _staff_headers()
    r = client.get("/api/v1/admin/content/products?limit=5", headers=h)
    assert r.status_code == 200
    body = r.json()
    assert "items" in body
    assert body["total"] >= 0
    assert len(body["items"]) <= 5


def test_product_create_patch_and_duplicate_name():
    h = _staff_headers()
    cats = client.get("/api/v1/admin/content/categories", headers=h)
    assert cats.status_code == 200
    category_list = cats.json()
    if not category_list:
        pytest.skip("no categories in db")
    category_id = category_list[0]["id"]
    name = f"CMS Test Product {uuid.uuid4().hex[:8]}"

    created = client.post(
        "/api/v1/admin/content/products",
        headers=h,
        json={
            "name": name,
            "category_id": category_id,
            "pack_quantity": 10,
            "pack_type": "пачка",
            "is_new": True,
        },
    )
    assert created.status_code == 201, created.text
    product = created.json()
    assert product["name"] == name
    assert product["pack_quantity"] == 10
    assert product["pack_fields_editable"] is True
    product_id = product["id"]

    dup = client.post(
        "/api/v1/admin/content/products",
        headers=h,
        json={
            "name": name,
            "category_id": category_id,
            "pack_quantity": 10,
        },
    )
    assert dup.status_code == 409

    patched = client.patch(
        f"/api/v1/admin/content/products/{product_id}",
        headers=h,
        json={"description": "Тест CMS", "is_new": False},
    )
    assert patched.status_code == 200
    assert patched.json()["description"] == "Тест CMS"
    assert patched.json()["is_new"] is False

    bulk = client.post(
        "/api/v1/admin/content/products/bulk",
        headers=h,
        json={
            "product_ids": [product_id],
            "is_hit": True,
            "is_new": True,
        },
    )
    assert bulk.status_code == 200, bulk.text
    bulk_body = bulk.json()
    assert bulk_body["updated"] == 1
    assert bulk_body["requested"] == 1

    got = client.get(f"/api/v1/admin/content/products/{product_id}", headers=h)
    assert got.status_code == 200
    assert got.json()["is_hit"] is True
    assert got.json()["is_new"] is True
    assert got.json()["variants"]


def test_link_targets_search_and_resolve():
    h = _staff_headers()
    r = client.get("/api/v1/admin/content/link-targets?q=каталог", headers=h)
    assert r.status_code == 200, r.text
    items = r.json()["items"]
    assert any(i["href"] == "/catalog" for i in items)

    resolved = client.get(
        "/api/v1/admin/content/link-targets/resolve",
        headers=h,
        params={"href": "/catalog"},
    )
    assert resolved.status_code == 200
    assert resolved.json()["label"] == "Каталог"


def test_upload_cms_media_banner_zone():
    h = _staff_headers()
    # minimal 1x1 PNG
    png = (
        b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01"
        b"\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15\xc4\x89"
        b"\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01"
        b"\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82"
    )
    r = client.post(
        "/api/v1/admin/content/media/banners",
        headers=h,
        files={"file": ("test.png", png, "image/png")},
    )
    assert r.status_code == 201, r.text
    assert r.json()["image_url"]


def test_category_and_faq_crud():
    h = _staff_headers()
    cat_name = f"CMS Cat {uuid.uuid4().hex[:6]}"

    cat_created = client.post(
        "/api/v1/admin/content/categories",
        headers=h,
        json={"name": cat_name},
    )
    assert cat_created.status_code == 201
    cat_id = cat_created.json()["id"]

    cat_patched = client.patch(
        f"/api/v1/admin/content/categories/{cat_id}",
        headers=h,
        json={"sort_order": 9999},
    )
    assert cat_patched.status_code == 200
    assert cat_patched.json()["sort_order"] == 9999

    faq_created = client.post(
        "/api/v1/admin/content/faq",
        headers=h,
        json={
            "category": "catalog",
            "question": f"Тестовый вопрос {uuid.uuid4().hex[:6]}?",
            "answer": "Тестовый ответ для CMS.",
        },
    )
    assert faq_created.status_code == 201
    faq_id = faq_created.json()["id"]

    faq_patched = client.patch(
        f"/api/v1/admin/content/faq/{faq_id}",
        headers=h,
        json={"is_active": False},
    )
    assert faq_patched.status_code == 200
    assert faq_patched.json()["is_active"] is False

    deleted_faq = client.delete(f"/api/v1/admin/content/faq/{faq_id}", headers=h)
    assert deleted_faq.status_code == 204

    deleted_cat = client.delete(
        f"/api/v1/admin/content/categories/{cat_id}",
        headers=h,
    )
    assert deleted_cat.status_code == 204


def test_banner_crud_and_public_list():
    h = _staff_headers()
    created = client.post(
        "/api/v1/admin/content/banners",
        headers=h,
        json={
            "title": f"CMS Banner {uuid.uuid4().hex[:6]}",
            "subtitle": "Тестовый подзаголовок",
            "image_url": "/brand/sva-10.svg",
            "link_url": "/catalog",
            "is_active": True,
        },
    )
    assert created.status_code == 201, created.text
    banner = created.json()
    banner_id = banner["id"]

    listed = client.get("/api/v1/admin/content/banners", headers=h)
    assert listed.status_code == 200
    assert any(row["id"] == banner_id for row in listed.json())

    public = client.get("/api/v1/banners")
    assert public.status_code == 200
    assert any(item["id"] == banner_id for item in public.json()["items"])

    patched = client.patch(
        f"/api/v1/admin/content/banners/{banner_id}",
        headers=h,
        json={"subtitle": "Обновлено"},
    )
    assert patched.status_code == 200
    assert patched.json()["subtitle"] == "Обновлено"

    deleted = client.delete(
        f"/api/v1/admin/content/banners/{banner_id}",
        headers=h,
    )
    assert deleted.status_code == 204


def test_home_stock_crud_and_public_list():
    h = _staff_headers()
    listed_before = client.get("/api/v1/admin/content/home-stock", headers=h)
    assert listed_before.status_code == 200
    before_count = len(listed_before.json())

    # Keep room under the 4-card limit for the create assertion.
    overflow_ids: list[str] = []
    if before_count >= 4:
        for row in listed_before.json()[3:]:
            overflow_ids.append(row["id"])
            deleted = client.delete(
                f"/api/v1/admin/content/home-stock/{row['id']}",
                headers=h,
            )
            assert deleted.status_code == 204

    created = client.post(
        "/api/v1/admin/content/home-stock",
        headers=h,
        json={
            "title": f"CMS Stock {uuid.uuid4().hex[:6]}",
            "price_label": "от 1 000 ₽",
            "image_url": "/brand/sva-10.svg",
            "link_url": "/catalog",
            "is_active": True,
        },
    )
    assert created.status_code == 201, created.text
    card = created.json()
    card_id = card["id"]

    listed = client.get("/api/v1/admin/content/home-stock", headers=h)
    assert listed.status_code == 200
    assert any(row["id"] == card_id for row in listed.json())

    public = client.get("/api/v1/home-stock")
    assert public.status_code == 200
    assert any(item["id"] == card_id for item in public.json()["items"])

    patched = client.patch(
        f"/api/v1/admin/content/home-stock/{card_id}",
        headers=h,
        json={"price_label": "от 1 200 ₽"},
    )
    assert patched.status_code == 200
    assert patched.json()["price_label"] == "от 1 200 ₽"

    deleted = client.delete(
        f"/api/v1/admin/content/home-stock/{card_id}",
        headers=h,
    )
    assert deleted.status_code == 204

    for oid in overflow_ids:
        # Best-effort restore is not required for the test assertion.
        _ = oid


def test_seasonality_crud_and_public_list():
    h = _staff_headers()
    created = client.post(
        "/api/v1/admin/content/seasonality",
        headers=h,
        json={
            "title": f"CMS Season {uuid.uuid4().hex[:6]}",
            "excerpt": "Весенняя подборка",
            "body": "Полный текст о трендах сезона.",
            "image_url": "/brand/sva-10.svg",
            "flower_links": [
                {"label": "Роза", "href": "/catalog"},
            ],
            "section": "trends",
            "is_active": True,
        },
    )
    assert created.status_code == 201, created.text
    post = created.json()
    post_id = post["id"]
    assert post["section"] == "trends"

    listed = client.get("/api/v1/admin/content/seasonality", headers=h)
    assert listed.status_code == 200
    assert any(row["id"] == post_id for row in listed.json())

    public = client.get("/api/v1/seasonality")
    assert public.status_code == 200
    assert any(item["id"] == post_id for item in public.json()["items"])

    patched = client.patch(
        f"/api/v1/admin/content/seasonality/{post_id}",
        headers=h,
        json={"excerpt": "Обновлено"},
    )
    assert patched.status_code == 200
    assert patched.json()["excerpt"] == "Обновлено"

    deleted = client.delete(
        f"/api/v1/admin/content/seasonality/{post_id}",
        headers=h,
    )
    assert deleted.status_code == 204


def test_delete_category_with_products_conflict():
    h = _staff_headers()
    cats = client.get("/api/v1/admin/content/categories", headers=h)
    assert cats.status_code == 200
    with_products = next((c for c in cats.json() if c["product_count"] > 0), None)
    if not with_products:
        pytest.skip("no category with products")
    r = client.delete(
        f"/api/v1/admin/content/categories/{with_products['id']}",
        headers=h,
    )
    assert r.status_code == 409


TINY_PNG = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01"
    b"\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15\xc4\x89"
    b"\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01"
    b"\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82"
)


def test_product_image_upload_list_main_delete():
    h = _staff_headers()
    cats = client.get("/api/v1/admin/content/categories", headers=h)
    assert cats.status_code == 200
    if not cats.json():
        pytest.skip("no categories")
    category_id = cats.json()[0]["id"]
    name = f"CMS Photo Product {uuid.uuid4().hex[:8]}"

    created = client.post(
        "/api/v1/admin/content/products",
        headers=h,
        json={
            "name": name,
            "category_id": category_id,
            "pack_quantity": 10,
        },
    )
    assert created.status_code == 201
    product_id = created.json()["id"]

    empty = client.get(f"/api/v1/admin/content/products/{product_id}/images", headers=h)
    assert empty.status_code == 200
    assert empty.json() == []

    up1 = client.post(
        f"/api/v1/admin/content/products/{product_id}/images",
        headers={**h, "Content-Type": "image/png"},
        content=TINY_PNG,
    )
    assert up1.status_code == 201, up1.text
    img1 = up1.json()
    assert img1["is_main"] is True

    up2 = client.post(
        f"/api/v1/admin/content/products/{product_id}/images",
        headers={**h, "Content-Type": "image/png"},
        content=TINY_PNG,
    )
    assert up2.status_code == 201
    img2 = up2.json()
    assert img2["is_main"] is False

    listed = client.get(f"/api/v1/admin/content/products/{product_id}/images", headers=h)
    assert listed.status_code == 200
    assert len(listed.json()) == 2

    main_patch = client.patch(
        f"/api/v1/admin/content/products/{product_id}/images/{img2['id']}",
        headers=h,
        json={"is_main": True},
    )
    assert main_patch.status_code == 200
    assert main_patch.json()["is_main"] is True

    reorder = client.patch(
        f"/api/v1/admin/content/products/{product_id}/images/order",
        headers=h,
        json={"image_ids": [img2["id"], img1["id"]]},
    )
    assert reorder.status_code == 200
    assert [i["id"] for i in reorder.json()] == [img2["id"], img1["id"]]

    public_images = client.get(f"/api/v1/catalog/{product_id}/images")
    assert public_images.status_code == 200
    assert len(public_images.json()) >= 2

    deleted = client.delete(
        f"/api/v1/admin/content/products/{product_id}/images/{img1['id']}",
        headers=h,
    )
    assert deleted.status_code == 204

    after = client.get(f"/api/v1/admin/content/products/{product_id}/images", headers=h)
    assert len(after.json()) == 1


def test_product_image_rejects_invalid_file():
    h = _staff_headers()
    cats = client.get("/api/v1/admin/content/categories", headers=h)
    if not cats.json():
        pytest.skip("no categories")
    created = client.post(
        "/api/v1/admin/content/products",
        headers=h,
        json={
            "name": f"CMS Bad Image {uuid.uuid4().hex[:6]}",
            "category_id": cats.json()[0]["id"],
            "pack_quantity": 10,
        },
    )
    product_id = created.json()["id"]
    bad = client.post(
        f"/api/v1/admin/content/products/{product_id}/images",
        headers={**h, "Content-Type": "text/plain"},
        content=b"not-an-image",
    )
    assert bad.status_code == 400


def test_1c_nomenclature_preview_and_import():
    from pathlib import Path

    fixture = (
        Path(__file__).resolve().parents[4]
        / "integration"
        / "1c"
        / "fixtures"
        / "minimal_catalog_full.json"
    )
    if not fixture.is_file():
        pytest.skip("1c fixture missing")

    h = _staff_headers()
    data = fixture.read_bytes()

    preview = client.post(
        "/api/v1/admin/content/sync/1c/nomenclature/preview",
        headers=h,
        files={"file": ("minimal_catalog_full.json", data, "application/json")},
    )
    assert preview.status_code == 200, preview.text
    body = preview.json()
    assert body["products_total"] == 1
    assert body["prices_total"] == 1
    assert body["stocks_total"] == 1
    assert body["characteristics_total"] == 1
    assert body["errors"] == []
    assert len(body["sample"]) == 1

    imported = client.post(
        "/api/v1/admin/content/sync/1c/nomenclature/import",
        headers=h,
        files={"file": ("minimal_catalog_full.json", data, "application/json")},
    )
    assert imported.status_code == 200, imported.text
    imp = imported.json()
    assert imp["products_total"] == 1
    assert imp["inserted"] + imp["updated"] == 1
    assert imp["prices_applied"] == 1
    assert imp["stocks_applied"] == 1
    assert imp["characteristics_applied"] == 1
    assert imp["errors"] == []

    status = client.get("/api/v1/admin/content/sync/1c/status", headers=h)
    assert status.status_code == 200
    assert len(status.json()["recent"]) >= 1
