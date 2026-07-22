"""Save and validate catalog product images (local disk or Yandex Object Storage)."""
from __future__ import annotations

import os
import re
from pathlib import Path

from app.core.config import get_settings
from app.integrations.object_storage import delete_catalog_object, put_catalog_object

_BACKEND_ROOT = Path(__file__).resolve().parents[2]

MAX_IMAGE_BYTES = 5 * 1024 * 1024
MAX_IMAGES_PER_PRODUCT = 12

_ALLOWED_MIME: dict[str, str] = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}

_MAGIC = (
    (b"\x89PNG\r\n\x1a\n", ".png", "image/png"),
    (b"\xff\xd8\xff", ".jpg", "image/jpeg"),
    (b"RIFF", ".webp", "image/webp"),
)

_CATALOG_PATH_RE = re.compile(
    r"^/catalog/[0-9a-f-]{36}/\d{3}\.(jpg|png|webp)$",
    re.I,
)


def catalog_public_dir() -> Path:
    raw = os.environ.get("CATALOG_PUBLIC_DIR")
    if raw:
        return Path(raw)
    return _BACKEND_ROOT.parent / "frontend" / "public" / "catalog"


def detect_image_ext(data: bytes, content_type: str | None) -> str | None:
    for magic, ext, _mime in _MAGIC:
        if ext == ".webp":
            if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
                return ".webp"
        elif data.startswith(magic):
            return ext
    if content_type:
        return _ALLOWED_MIME.get(content_type.lower().split(";")[0].strip())
    return None


def validate_image_upload(
    data: bytes,
    content_type: str | None,
) -> str:
    if not data:
        msg = "Файл пустой"
        raise ValueError(msg)
    if len(data) > MAX_IMAGE_BYTES:
        msg = "Файл больше 5 МБ"
        raise ValueError(msg)
    ext = detect_image_ext(data, content_type)
    if ext is None:
        msg = "Допустимы только JPEG, PNG и WebP"
        raise ValueError(msg)
    return ext


def image_rel_path(product_id: str, sort_order: int, ext: str) -> str:
    return f"/catalog/{product_id}/{sort_order:03d}{ext}"


def catalog_rel_path(image_path: str) -> str:
    """Нормализует путь к виду /catalog/{uuid}/001.ext из URL или относительного пути."""
    raw = image_path.strip().split("?", 1)[0]
    if raw.startswith("http://") or raw.startswith("https://"):
        marker = "/catalog/"
        idx = raw.find(marker)
        if idx < 0:
            msg = "Некорректный URL изображения каталога"
            raise ValueError(msg)
        raw = raw[idx:]
    if raw.startswith("/media/catalog/"):
        raw = "/catalog/" + raw.removeprefix("/media/catalog/").lstrip("/")
    if not raw.startswith("/catalog/"):
        raw = f"/catalog/{raw.lstrip('/')}"
    normalize_image_path(raw)
    return raw


def image_object_key(image_path: str) -> str:
    rel = catalog_rel_path(image_path)
    return rel.removeprefix("/").lstrip("/")


def public_image_url(rel_path: str) -> str:
    settings = get_settings()
    if not settings.cdn_public_url:
        return rel_path
    base = settings.cdn_public_url.rstrip("/")
    path = rel_path if rel_path.startswith("/") else f"/{rel_path}"
    return f"{base}{path}"


def image_disk_path(image_path: str, public_dir: Path | None = None) -> Path:
    root = public_dir or catalog_public_dir()
    rel = catalog_rel_path(image_path).removeprefix("/catalog/").lstrip("/")
    return root / rel


def save_product_image(
    *,
    product_id: str,
    sort_order: int,
    ext: str,
    data: bytes,
    public_dir: Path | None = None,
) -> str:
    rel = image_rel_path(product_id, sort_order, ext)
    settings = get_settings()
    if settings.s3_catalog_configured:
        key = image_object_key(rel)
        put_catalog_object(key=key, data=data, settings=settings)
        return public_image_url(rel)

    dest = image_disk_path(rel, public_dir)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(data)
    return rel


def delete_product_image_file(
    image_path: str,
    public_dir: Path | None = None,
) -> None:
    settings = get_settings()
    if settings.s3_catalog_configured:
        delete_catalog_object(key=image_object_key(image_path), settings=settings)

    path = image_disk_path(image_path, public_dir)
    if path.is_file():
        path.unlink()
    parent = path.parent
    if parent.is_dir() and not any(parent.iterdir()):
        parent.rmdir()


def normalize_image_path(image_path: str) -> str:
    rel = image_path.strip().split("?", 1)[0]
    if rel.startswith("http://") or rel.startswith("https://"):
        rel = catalog_rel_path(rel)
    if not _CATALOG_PATH_RE.match(rel):
        msg = "Некорректный путь изображения"
        raise ValueError(msg)
    return rel
