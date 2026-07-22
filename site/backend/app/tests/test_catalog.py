import uuid

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

_HEADERS = {"X-Request-ID": str(uuid.uuid4())}


def _catalog(body: dict) -> list:
    return body["items"]


def _auth_headers() -> dict:
    r = client.post(
        "/api/v1/auth/login",
        json={"username": "demo", "password": "SvaDemo_2026!"},
        headers=_HEADERS,
    )
    assert r.status_code == 200
    return {**_HEADERS, "Authorization": f"Bearer {r.json()['access_token']}"}


def test_catalog_resolve_links_for_cart():
    headers = _auth_headers()
    items = _catalog(client.get("/api/v1/catalog", headers=headers).json())
    assert items
    link_id = items[0]["link_id"]
    r = client.post(
        "/api/v1/catalog/resolve-links",
        json={"link_ids": [link_id]},
        headers=headers,
    )
    assert r.status_code == 200, r.text
    resolved = r.json()
    assert len(resolved) == 1
    row = resolved[0]
    assert row["link_id"] == link_id
    assert row["product_id"] == items[0]["id"]
    assert "name" in row
    assert "stock_quantity" in row
    assert "price_rub" in row
    assert row["price_rub"] == items[0]["price_rub"]
    assert row["pack_quantity"] == items[0]["pack_quantity"]
    assert "max_preorder_quantity" in row


def test_catalog_list_returns_products():
    r = client.get("/api/v1/catalog", headers=_HEADERS)
    assert r.status_code == 200
    body = r.json()
    items = _catalog(body)
    assert isinstance(items, list)
    assert len(items) >= 8
    assert body["total"] >= len(items)
    first = items[0]
    assert "id" in first
    assert "link_id" in first
    assert "available_growths" in first


def test_catalog_filters_from_database():
    r = client.get(
        "/api/v1/meta/catalog/filters",
        params={"scope": "in_stock"},
        headers=_HEADERS,
    )
    assert r.status_code == 200, r.text
    r_facets = client.get(
        "/api/v1/catalog/facets",
        params={"scope": "in_stock"},
        headers=_HEADERS,
    )
    assert r_facets.status_code == 200, r_facets.text
    r_alias = client.get(
        "/api/v1/catalog/filters",
        params={"scope": "in_stock"},
        headers=_HEADERS,
    )
    assert r_alias.status_code == 200
    body = r.json()
    assert len(body["categories"]) >= 1
    assert body["categories"][0]["id"]
    assert body["categories"][0]["name"]
    assert body["categories"][0]["product_count"] >= 1
    attrs = body.get("attributes_by_category") or {}
    assert isinstance(attrs, dict)
    assert any(
        len(v.get("growth_cm") or []) > 0 or len(v.get("sizes") or []) > 0
        for v in attrs.values()
    )


def test_catalog_pagination():
    r = client.get(
        "/api/v1/catalog",
        params={"scope": "in_stock", "limit": 4, "offset": 0},
        headers=_HEADERS,
    )
    assert r.status_code == 200
    body = r.json()
    assert len(_catalog(body)) <= 4
    assert body["total"] >= 8
    assert body["limit"] == 4
    r2 = client.get(
        "/api/v1/catalog",
        params={"scope": "in_stock", "limit": 4, "offset": 4},
        headers=_HEADERS,
    )
    page2 = _catalog(r2.json())
    if page2:
        assert page2[0]["id"] != _catalog(body)[0]["id"]


def test_catalog_empty_filter_200():
    r = client.get(
        "/api/v1/catalog",
        params={"q": "zzz-nonexistent-product-xyz"},
        headers=_HEADERS,
    )
    assert r.status_code == 200
    assert _catalog(r.json()) == []
    assert r.json()["total"] == 0


def test_catalog_sort_price_asc():
    r = client.get(
        "/api/v1/catalog",
        params={"limit": 20, "sort": "price_asc"},
        headers=_HEADERS,
    )
    assert r.status_code == 200
    prices = [float(i["price_rub"]) for i in _catalog(r.json())]
    assert len(prices) >= 2
    assert prices == sorted(prices)


def test_catalog_sort_name_asc():
    r = client.get(
        "/api/v1/catalog",
        params={"limit": 20, "sort": "name_asc"},
        headers=_HEADERS,
    )
    assert r.status_code == 200
    names = [i["name"] for i in _catalog(r.json())]
    assert len(names) >= 2
    assert names == sorted(names)


def test_catalog_sort_invalid_returns_422():
    r = client.get(
        "/api/v1/catalog",
        params={"sort": "not_a_sort"},
        headers=_HEADERS,
    )
    assert r.status_code == 422


def test_catalog_name_search_fuzzy():
    r_all = client.get("/api/v1/catalog", params={"limit": 50}, headers=_HEADERS)
    assert r_all.status_code == 200
    items = _catalog(r_all.json())
    assert items
    sample_name = items[0]["name"]
    first_token = sample_name.split()[0]
    if len(first_token) < 2:
        return
  # дефис ↔ пробел, регистр
    hyphen_variant = first_token.replace("-", " ").replace("–", " ")
    r = client.get(
        "/api/v1/catalog",
        params={"q": hyphen_variant.upper(), "limit": 50},
        headers=_HEADERS,
    )
    assert r.status_code == 200
    found = _catalog(r.json())
    assert any(i["id"] == items[0]["id"] for i in found), (
        f"expected match for {sample_name!r} via {hyphen_variant!r}"
    )


def test_catalog_category_and_color_and_combined():
    r_all = client.get("/api/v1/catalog", params={"limit": 200}, headers=_HEADERS)
    all_items = _catalog(r_all.json())
    with_category = [i for i in all_items if i.get("category_id")]
    assert with_category, "expected category_id on catalog items"
    category_id = with_category[0]["category_id"]
    r_cat = client.get(
        "/api/v1/catalog",
        params={"category_id": category_id, "limit": 200},
        headers=_HEADERS,
    )
    cat_items = _catalog(r_cat.json())
    assert len(cat_items) >= 1
    assert len(cat_items) < len(all_items)
    r_color = client.get(
        "/api/v1/catalog",
        params={"color_name": "Красные", "limit": 200},
        headers=_HEADERS,
    )
    color_items = _catalog(r_color.json())
    assert len(color_items) >= 1
    r_both = client.get(
        "/api/v1/catalog",
        params={"category_id": category_id, "color_name": "Красные", "limit": 200},
        headers=_HEADERS,
    )
    both = _catalog(r_both.json())
    assert len(both) <= len(cat_items)


def test_catalog_roses_have_multiple_growths_in_tags():
    r = client.get("/api/v1/catalog", params={"limit": 200}, headers=_HEADERS)
    items = _catalog(r.json())
    multi = [i for i in items if len(i.get("available_growths") or []) >= 2]
    assert len(multi) >= 1


def test_catalog_size_filter():
    r = client.get("/api/v1/catalog", params={"limit": 200}, headers=_HEADERS)
    items = _catalog(r.json())
    sized = next((i for i in items if i.get("available_sizes")), None)
    assert sized is not None, "expected at least one product with sizes"
    size = sized["available_sizes"][0]
    r_filtered = client.get(
        "/api/v1/catalog",
        params={"size": size, "limit": 50},
        headers=_HEADERS,
    )
    assert r_filtered.status_code == 200
    assert len(_catalog(r_filtered.json())) >= 1


def test_catalog_weight_filter_accepts_params():
    r = client.get(
        "/api/v1/catalog",
        params={"weight_g_min": 300, "weight_g_max": 400, "limit": 50},
        headers=_HEADERS,
    )
    assert r.status_code == 200


def test_product_variants_endpoint():
    r = client.get("/api/v1/catalog", params={"limit": 5}, headers=_HEADERS)
    pid = _catalog(r.json())[0]["id"]
    r2 = client.get(f"/api/v1/catalog/{pid}/variants", headers=_HEADERS)
    assert r2.status_code == 200
    variants = r2.json()
    assert len(variants) >= 1


def test_catalog_product_detail():
    r = client.get("/api/v1/catalog", headers=_HEADERS)
    pid = _catalog(r.json())[0]["id"]
    r2 = client.get(f"/api/v1/catalog/{pid}", headers=_HEADERS)
    assert r2.status_code == 200
    assert r2.json()["id"] == pid


def test_catalog_scopes_do_not_mix():
    headers = _auth_headers()
    r_stock = client.get(
        "/api/v1/catalog", params={"scope": "in_stock", "limit": 200}, headers=_HEADERS
    )
    r_transit = client.get(
        "/api/v1/catalog",
        params={"scope": "transit", "limit": 200},
        headers=headers,
    )
    assert r_stock.status_code == 200
    assert r_transit.status_code == 200
    stock_items = _catalog(r_stock.json())
    transit_items = _catalog(r_transit.json())
    assert len(stock_items) >= 10
    assert len(transit_items) >= 1
    # Складской список — только позиции с остатком; in_transit может быть true,
    # если у того же SKU есть и предзаказ (товар виден в обоих scope).
    assert all(int(i.get("stock_quantity") or 0) > 0 for i in stock_items)
    assert all(i.get("in_transit") for i in transit_items)

def test_catalog_transit_scope_unauthorized():
    r = client.get(
        "/api/v1/catalog",
        params={"scope": "transit", "limit": 10},
        headers=_HEADERS,
    )
    assert r.status_code == 401


def test_catalog_product_not_found():
    r = client.get(
        "/api/v1/catalog/00000000-0000-4000-8000-000000000099",
        headers=_HEADERS,
    )
    assert r.status_code == 404
    assert r.json()["error_code"] == "NOT_FOUND"
