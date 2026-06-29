"""HTTP cache policies (ADR-010, phase 11.6)."""
from __future__ import annotations

import hashlib
import json
from typing import Any

from fastapi import Request, Response
from starlette.responses import Response as StarletteResponse

CACHE_FAQ = "public, max-age=3600, stale-while-revalidate=60"
CACHE_COMPANY_STATS = "public, max-age=1800"
CACHE_CATALOG_FILTERS = "public, max-age=300"
PRIVATE_NO_STORE = "private, no-store"


def weak_etag(payload: bytes) -> str:
    digest = hashlib.sha256(payload).hexdigest()[:16]
    return f'W/"{digest}"'


def canonical_json_bytes(data: Any) -> bytes:
    return json.dumps(
        data,
        sort_keys=True,
        separators=(",", ":"),
        default=str,
    ).encode()


def etag_matches(if_none_match: str | None, etag: str) -> bool:
    if not if_none_match:
        return False
    normalized = etag.removeprefix("W/").strip('"')
    for part in if_none_match.split(","):
        candidate = part.strip().removeprefix("W/").strip('"')
        if candidate == normalized:
            return True
    return False


def set_cache_control(response: Response, value: str) -> None:
    response.headers["Cache-Control"] = value


def build_cached_json_response(
    request: Request,
    data: Any,
    cache_control: str,
    *,
    with_etag: bool = False,
    x_cache: str | None = None,
) -> StarletteResponse:
    body = canonical_json_bytes(data)
    headers = {
        "Cache-Control": cache_control,
        "Content-Type": "application/json",
    }
    if x_cache:
        headers["X-Cache"] = x_cache
    if with_etag:
        etag = weak_etag(body)
        headers["ETag"] = etag
        if etag_matches(request.headers.get("if-none-match"), etag):
            return StarletteResponse(status_code=304, headers=headers)
    return StarletteResponse(content=body, headers=headers, media_type="application/json")
