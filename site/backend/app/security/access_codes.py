from __future__ import annotations

import hashlib
import hmac
import re
import secrets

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


def legacy_hash_access_code(normalized: str) -> str:
    """Pre-P.25 SHA-256 (dual-verify for existing invites)."""
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()


def hash_access_code(normalized: str, *, pepper: str) -> str:
    """HMAC-SHA256 with server-side pepper (P.25)."""
    return hmac.new(
        pepper.encode("utf-8"),
        normalized.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def access_code_lookup_hashes(normalized: str, *, pepper: str) -> list[str]:
    """HMAC first, then legacy SHA-256 for invites issued before pepper rollout."""
    return [
        hash_access_code(normalized, pepper=pepper),
        legacy_hash_access_code(normalized),
    ]


def verify_access_code_hash(normalized: str, stored_hash: str, *, pepper: str) -> bool:
    for candidate in access_code_lookup_hashes(normalized, pepper=pepper):
        if hmac.compare_digest(candidate, stored_hash):
            return True
    return False


def generate_access_code() -> str:
    part = "".join(secrets.choice(_ALPHABET) for _ in range(8))
    return f"{CODE_PREFIX}-{part[:4]}-{part[4:]}"


def is_valid_access_code_format(normalized: str) -> bool:
    return bool(_CODE_BODY_RE.match(normalized))
