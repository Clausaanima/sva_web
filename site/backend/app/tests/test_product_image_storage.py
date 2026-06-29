from app.services.product_image_storage import (
    MAX_IMAGE_BYTES,
    detect_image_ext,
    validate_image_upload,
)

TINY_PNG = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01"
    b"\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15\xc4\x89"
    b"\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01"
    b"\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82"
)


def test_detect_png():
    assert detect_image_ext(TINY_PNG, "image/png") == ".png"


def test_validate_rejects_large_file():
    import pytest

    with pytest.raises(ValueError, match="5 МБ"):
        validate_image_upload(b"x" * (MAX_IMAGE_BYTES + 1), "image/png")


def test_validate_rejects_text():
    import pytest

    with pytest.raises(ValueError, match="JPEG"):
        validate_image_upload(b"hello", "text/plain")
