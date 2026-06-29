"""Save and validate catalog product images on local disk."""
from __future__ import annotations

import os
import re
from pathlib import Path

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


def image_disk_path(image_path: str, public_dir: Path | None = None) -> Path:
    root = public_dir or catalog_public_dir()
    rel = image_path.removeprefix("/catalog/").lstrip("/")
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
    dest = image_disk_path(rel, public_dir)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(data)
    return rel


def delete_product_image_file(
    image_path: str,
    public_dir: Path | None = None,
) -> None:
    path = image_disk_path(image_path, public_dir)
    if path.is_file():
        path.unlink()
    parent = path.parent
    if parent.is_dir() and not any(parent.iterdir()):
        parent.rmdir()


def normalize_image_path(image_path: str) -> str:
    if not re.match(r"^/catalog/[0-9a-f-]{36}/\d{3}\.(jpg|png|webp)$", image_path, re.I):
        msg = "Некорректный путь изображения"
        raise ValueError(msg)
    return image_path
