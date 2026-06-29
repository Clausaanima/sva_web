"""CLI smoke for local/staging (development-plan 3.8). Exit 0 on success."""
from __future__ import annotations

import sys
import time
import uuid
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from app.tests.catalog_helpers import first_in_stock_line  # noqa: E402
from scripts.seed_dev_data import DEMO_CLIENT_ID  # noqa: E402


def main() -> int:
    started = time.perf_counter()
    client = TestClient(app)
    rid = str(uuid.uuid4())
    headers = {"X-Request-ID": rid}

    steps: list[tuple[str, int]] = []

    r = client.post(
        "/api/v1/auth/login",
        json={"username": "demo", "password": "SvaDemo_2026!"},
        headers=headers,
    )
    steps.append(("login", r.status_code))
    if r.status_code != 200:
        _fail(steps, started)
        return 1
    auth = {**headers, "Authorization": f"Bearer {r.json()['access_token']}"}

    for name, method, path, kwargs in (
        ("health", "get", "/health", {"headers": headers}),
        ("catalog", "get", "/api/v1/catalog", {"headers": headers}),
        ("transit", "get", "/api/v1/catalog/transit", {"headers": auth}),
        ("clients", "get", "/api/v1/clients", {"headers": auth}),
    ):
        resp = getattr(client, method)(path, **kwargs)
        steps.append((name, resp.status_code))
        if resp.status_code not in (200, 201):
            _fail(steps, started)
            return 1

    line = first_in_stock_line(client, auth)
    order = client.post(
        "/api/v1/orders",
        json={
            "client_id": DEMO_CLIENT_ID,
            "delivery_date": (date.today() + timedelta(days=4)).isoformat(),
            "delivery_slot": "first_half",
            "items": [
                {
                    "link_id": line["link_id"],
                    "quantity": 2,
                    "price_rub": float(line["price_rub"]),
                }
            ],
        },
        headers=auth,
    )
    steps.append(("create_order", order.status_code))
    if order.status_code != 201:
        _fail(steps, started)
        return 1

    oid = order.json()["id"]
    listed = client.get("/api/v1/orders", headers=auth)
    steps.append(("list_orders", listed.status_code))
    mc = client.get(f"/api/v1/orders/{oid}/manager-contact", headers=auth)
    steps.append(("manager_contact", mc.status_code))

    elapsed = time.perf_counter() - started
    if listed.status_code != 200 or mc.status_code != 200:
        _fail(steps, started)
        return 1

    print(f"SMOKE_OK steps={len(steps)} elapsed={elapsed:.2f}s request_id={rid}")
    return 0


def _fail(steps: list[tuple[str, int]], started: float) -> None:
    elapsed = time.perf_counter() - started
    detail = ", ".join(f"{n}={c}" for n, c in steps)
    print(f"SMOKE_FAIL {detail} elapsed={elapsed:.2f}s", file=sys.stderr)


if __name__ == "__main__":
    sys.exit(main())
