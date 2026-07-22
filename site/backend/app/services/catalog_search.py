"""Нормализация и поиск по наименованию сорта (учёт ё/е, дефисов, латиницы)."""
from __future__ import annotations

import re

# Пары «латиница ↔ кириллица» для частых названий в каталоге.
_FLOWER_SYNONYMS: dict[str, tuple[str, ...]] = {
    "rose": ("роза",),
    "роза": ("rose",),
    "eustoma": ("эустома",),
    "эустома": ("eustoma",),
    "carnation": ("гвоздика",),
    "гвоздика": ("carnation",),
    "chrysanthemum": ("хризантема",),
    "хризантема": ("chrysanthemum",),
    "alstroemeria": ("альстромерия",),
    "альстромерия": ("alstroemeria",),
    "gypsophila": ("гипсофила",),
    "гипсофила": ("gypsophila",),
    "hydrangea": ("гортензия",),
    "гортензия": ("hydrangea",),
    "tulip": ("тюльпан",),
    "тюльпан": ("tulip",),
    "lily": ("лилия",),
    "лилия": ("lily",),
    "peony": ("пион",),
    "пион": ("peony",),
    "ranunculus": ("ранункулюс",),
    "ранункулюс": ("ranunculus",),
}

_DASH_CHARS = "-–—―‐‑‒⁃"
_QUOTE_CHARS = "«»\"'`„“”‚‘’()[]{}"
_MIN_TOKEN_LEN = 2


def normalize_catalog_name(text: str) -> str:
    """Единый ключ для сравнения наименований (Python и параметры SQL)."""
    if not text:
        return ""
    s = text.lower().strip()
    s = s.replace("ё", "е")
    for ch in _DASH_CHARS:
        s = s.replace(ch, " ")
    s = s.replace("×", " ")
    s = re.sub(r"(?<=\s)[xх](?=\s)", " ", s)
    for ch in _QUOTE_CHARS:
        s = s.replace(ch, " ")
    for ch in "ьъ":
        s = s.replace(ch, "")
    s = re.sub(r"[^a-zа-я0-9]+", " ", s)
    return " ".join(s.split())


def tokenize_catalog_query(q: str) -> list[str]:
    key = normalize_catalog_name(q)
    if not key:
        return []
    tokens: list[str] = []
    for raw in key.split():
        if len(raw) >= _MIN_TOKEN_LEN or raw.isdigit():
            tokens.append(raw)
    return tokens


def token_search_variants(token: str) -> list[str]:
    base = normalize_catalog_name(token)
    if not base:
        return []
    variants: set[str] = {base}
    for alt in _FLOWER_SYNONYMS.get(base, ()):
        normalized = normalize_catalog_name(alt)
        if normalized:
            variants.add(normalized)
    return sorted(variants)


def expand_catalog_search_tokens(q: str) -> list[list[str]]:
    """Список групп: внутри группы — OR (синонимы), между группами — AND."""
    groups: list[list[str]] = []
    for token in tokenize_catalog_query(q):
        groups.append(token_search_variants(token))
    return groups


def catalog_name_key_sql(column_sql: str) -> str:
    """SQL-выражение, зеркалящее normalize_catalog_name для колонки."""
    lowered = f"lower({column_sql})"
    yo = f"replace({lowered}, 'ё', 'е')"
    step = yo
    for ch in _DASH_CHARS:
        step = f"replace({step}, '{ch}', ' ')"
    step = f"replace({step}, '×', ' ')"
    step = f"regexp_replace({step}, '(^| )[xх]( |$)', '\\1 \\2', 'g')"
    for ch in _QUOTE_CHARS:
        if ch == "'":
            step = f"replace({step}, '''', ' ')"
        else:
            step = f"replace({step}, '{ch}', ' ')"
    for ch in "ьъ":
        step = f"replace({step}, '{ch}', '')"
    return (
        f"trim(regexp_replace({step}, '[^a-zа-я0-9]+', ' ', 'g'))"
    )


def build_catalog_name_search_clause(
    name_column: str,
    q: str,
    *,
    param_prefix: str = "catalog_q",
) -> tuple[str, dict[str, str]]:
    """Строит SQL-предикат для поиска по имени.

    Использует ILIKE на исходном столбце — позволяет PostgreSQL применять
    GIN-индекс idx_products_name_trgm (gin_trgm_ops) вместо seq-scan.
    Токены предварительно нормализованы Python-слоем (ё→е, убраны ь/ъ).
    """
    groups = expand_catalog_search_tokens(q)
    if not groups:
        return "TRUE", {}

    parts: list[str] = []
    params: dict[str, str] = {}

    for i, variants in enumerate(groups):
        or_parts: list[str] = []
        for j, variant in enumerate(variants):
            pname = f"{param_prefix}_{i}_{j}"
            # ILIKE + '%token%' позволяет GIN trgm-индексу работать (в отличие от position()).
            or_parts.append(f"{name_column} ILIKE '%' || :{pname} || '%'")
            params[pname] = variant
        parts.append(f"({' OR '.join(or_parts)})")

    return " AND ".join(parts), params
