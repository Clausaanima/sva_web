from __future__ import annotations

import asyncio
import base64
from pathlib import Path

import httpx

from app.core.config import Settings

_CATALOG_DIR = Path(__file__).resolve().parents[2] / "frontend" / "public" / "catalog"

_MIME = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
}


def _catalog_relative_path(url: str) -> str | None:
    raw = url.strip()
    for marker in ("/media/catalog/", "/catalog/"):
        if marker in raw:
            return raw.split(marker, 1)[1].split("?", 1)[0].lstrip("/")
    return None


def _read_local_catalog_file(url: str) -> tuple[bytes, str] | None:
    rel = _catalog_relative_path(url)
    if not rel:
        return None
    path = (_CATALOG_DIR / rel).resolve()
    try:
        path.relative_to(_CATALOG_DIR.resolve())
    except ValueError:
        return None
    if not path.is_file():
        return None
    mime = _MIME.get(path.suffix.lower(), "image/jpeg")
    return path.read_bytes(), mime


def _decode_data_url(url: str) -> tuple[bytes, str] | None:
    if not url.startswith("data:") or "," not in url:
        return None
    header, payload = url.split(",", 1)
    mime = "image/png"
    if header.startswith("data:") and ";" in header:
        mime = header[5:].split(";", 1)[0] or mime
    try:
        return base64.b64decode(payload), mime
    except (ValueError, TypeError):
        return None


async def load_catalog_image(
    image_url: str | None,
    settings: Settings,
) -> tuple[bytes, str] | None:
    if not image_url or not image_url.strip():
        return None
    raw = image_url.strip()
    if raw.startswith("data:"):
        return _decode_data_url(raw)
    local = await asyncio.to_thread(_read_local_catalog_file, image_url)
    if local:
        return local
    raw = image_url.strip()
    if not raw.startswith("http"):
        base = settings.site_public_url.rstrip("/")
        raw = f"{base}{raw}" if raw.startswith("/") else f"{base}/{raw}"
    try:
        async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
            r = await client.get(raw)
        if r.status_code != 200 or not r.content:
            return None
        mime = r.headers.get("content-type", "image/jpeg").split(";")[0].strip()
        if not mime.startswith("image/"):
            mime = "image/jpeg"
        return r.content, mime
    except httpx.HTTPError:
        return None
