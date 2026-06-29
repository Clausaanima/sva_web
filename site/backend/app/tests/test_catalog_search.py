from app.services.catalog_search import (
    expand_catalog_search_tokens,
    normalize_catalog_name,
    tokenize_catalog_query,
)


def test_normalize_yo_and_dashes():
    assert normalize_catalog_name("Ёлка") == "елка"
    assert normalize_catalog_name("Эустома-Ми") == "эустома ми"
    assert normalize_catalog_name("Rose  —  Red") == "rose red"


def test_normalize_quotes_and_soft_sign():
    assert normalize_catalog_name("«Пион»") == "пион"
    assert normalize_catalog_name("Тюльпан") == "тюлпан"


def test_tokenize_splits_words():
    assert tokenize_catalog_query("  Red   Naomi  ") == ["red", "naomi"]


def test_synonym_expansion_rose():
    groups = expand_catalog_search_tokens("rose")
    assert len(groups) == 1
    flat = set(groups[0])
    assert "rose" in flat and "роза" in flat


def test_multi_token_and():
    assert tokenize_catalog_query("red naomi") == ["red", "naomi"]
    assert len(expand_catalog_search_tokens("red naomi")) == 2
