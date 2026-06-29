import asyncio



import pytest



from app.schemas.fitting_room import HarmonyItemIn, VisualizeItemIn
from app.services.fitting_room_ai_service import (
    FittingRoomAiService,
    _reference_caption,
    _rules_notes,
    _visualize_prompt,
)





def test_visualize_prompt_vases_not_bouquet():
    prompt = _visualize_prompt(
        [
            VisualizeItemIn(product_name="Роза", color_name="Красный"),
            VisualizeItemIn(product_name="Хризантема", color_name="Белый"),
        ]
    )
    assert "прозрачных" in prompt and "ваза 1" in prompt and "ваза 2" in prompt
    assert "«Роза»" in prompt and "«Красный»" in prompt
    assert "Не добавлять" in prompt


def test_reference_caption_strict_names():
    cap = _reference_caption(1, VisualizeItemIn(product_name="Роза", color_name="Красный"))
    assert "«Роза»" in cap and "«Красный»" in cap
    assert "Не меняй оттенок" in cap


def test_harmony_single_gamut():

    notes = _rules_notes(

        [HarmonyItemIn(product_name="Роза", color_name="Красный")]

    )

    assert any("Монохром" in n for n in notes)





def test_extract_palette_solid_red():

    notes = _rules_notes(

        [

            HarmonyItemIn(product_name="A", color_name="Красный"),

            HarmonyItemIn(product_name="B", color_name="Бордовый"),

        ]

    )

    assert any("Палитра" in n for n in notes)





def test_analyze_fallback_rules(monkeypatch):

    monkeypatch.setenv("GIGACHAT_CREDENTIALS", "")
    monkeypatch.setenv("OLLAMA_ENABLED", "false")

    svc = FittingRoomAiService()

    out = asyncio.run(

        svc.analyze_harmony([HarmonyItemIn(product_name="Роза", color_name="Белый")])

    )

    assert out["source"] == "rules"

    assert out["notes"]





def test_ai_status_without_keys(monkeypatch):
    monkeypatch.setenv("GIGACHAT_CREDENTIALS", "")
    svc = FittingRoomAiService()
    status = asyncio.run(svc.ai_status())
    assert status["gigachat"]["available"] is False
    assert status["bouquet_sketch"]["available"] is False
    assert status["browser_cutout"]["available"] is True

