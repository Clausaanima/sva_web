from __future__ import annotations

import hashlib
import re
import secrets
import string

CODE_PREFIX = "SVFA"
_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
_CODE_BODY_RE = re.compile(
    rf"^{CODE_PREFIX}-[{_ALPHABET}]{{4}}-[{_ALPHABET}]{{4}}$",
    re.IGNORECASE,
)


def normalize_access_code(raw: str) -> str:
    cleaned = raw.strip().upper().replace(" ", "")
    if cleaned.startswith(CODE_PREFIX) and "-" not in cleaned:
        body = cleaned[len(CODE_PREFIX) :]
        if len(body) == 8:
            cleaned = f"{CODE_PREFIX}-{body[:4]}-{body[4:]}"
    return cleaned


def hash_access_code(normalized: str) -> str:
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()


def generate_access_code() -> str:
    part = "".join(secrets.choice(_ALPHABET) for _ in range(8))
    return f"{CODE_PREFIX}-{part[:4]}-{part[4:]}"


def is_valid_access_code_format(normalized: str) -> bool:
    return bool(_CODE_BODY_RE.match(normalized))
