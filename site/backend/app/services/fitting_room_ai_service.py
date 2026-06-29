from __future__ import annotations



import httpx



from app.core.config import get_settings

from app.integrations.catalog_images import load_catalog_image
from app.integrations.gigachat_client import GigaChatClient
from app.schemas.fitting_room import HarmonyItemIn, VisualizeItemIn





def _rules_notes(items: list[HarmonyItemIn]) -> list[str]:

    if not items:

        return [

            "Добавьте позиции на стол — подсказку можно получить снова.",

        ]

    colors = [

        c

        for c in {i.color_name.strip() for i in items if i.color_name and i.color_name.strip()}

    ]

    notes: list[str] = []

    if len(colors) == 1:

        notes.append(

            f"Монохром: «{colors[0]}» — спокойное сочетание, акцент на фактуре и форме."

        )

    elif len(colors) >= 4:

        notes.append(

            f"Много гамм ({len(colors)}) — упростите палитру до 2–3 оттенков для цельного букета."

        )

    else:

        notes.append(f"Палитра: {', '.join(colors)} — сверьте контраст на столе и у менеджера.")

    notes.append(

        "AI-совет ориентировочный; свежесть и оттенок поставки уточняйте при заказе."

    )

    return notes





def _harmony_prompt(items: list[HarmonyItemIn]) -> str:

    lines = []

    for i in items:

        part = i.product_name

        if i.color_name:

            part += f", гамма {i.color_name}"

        if i.variant_label:

            part += f", {i.variant_label}"

        lines.append(f"- {part}")

    return (

        "Ты флорист-консультант оптового B2B. Клиент собрал срезки на виртуальном столе. "

        "Дай 3–4 коротких предложения по-русски: сочетание гамм, риски контраста, "

        "совет по масштабу/ростовке. Без markdown.\n\nПозиции:\n"

        + "\n".join(lines)

    )





def _reference_caption(idx: int, item: VisualizeItemIn) -> str:
    gamut = (item.color_name or "").strip() or "не указана в каталоге"
    variant = (item.variant_label or "").strip()
    extra = f" Вариант: {variant}." if variant else ""
    return (
        f"Эталонное фото для вазы {idx}. "
        f"Наименование (только это, без синонимов): «{item.product_name.strip()}». "
        f"Гамма (только эта, оттенок как на фото): «{gamut}».{extra} "
        "Не меняй оттенок и форму относительно фото. Не добавляй другие сорта."
    )


def _visualize_prompt(items: list[VisualizeItemIn]) -> str:
    """Сцена в вазах; названия/гаммы — строго из каталога (см. эталонные фото)."""
    slots: list[str] = []
    for idx, i in enumerate(items[:8], start=1):
        gamut = (i.color_name or "").strip() or "—"
        slots.append(
            f"ваза {idx}: «{i.product_name.strip()}», гамма «{gamut}» (как на эталонном фото {idx})"
        )
    n = len(slots)
    lineup = "; ".join(slots)
    return (
        f"Фотореалистичная студийная сцена: ровно {n} одинаковых прозрачных цилиндрических "
        "стеклянных ваз в один ряд, одинаковая высота и уровень воды. "
        f"Слева направо строго: {lineup}. "
        "Цвет каждого цветка — только как на соответствующем эталонном фото, без сдвига оттенка. "
        "Не добавлять цветы, гаммы или подписи, которых нет в списке. "
        "Нейтральный светло-серый фон, мягкий свет, фронтальный ракурс. "
        "Без букета, упаковки, лент, людей, текста и водяных знаков на изображении."
    )


async def _load_reference_photos(
    items: list[VisualizeItemIn],
) -> list[tuple[str, bytes, str]]:
    settings = get_settings()
    refs: list[tuple[str, bytes, str]] = []
    for idx, item in enumerate(items[:8], start=1):
        loaded = await load_catalog_image(item.image_url, settings)
        if not loaded:
            continue
        data, mime = loaded
        refs.append((_reference_caption(idx, item), data, mime))
    return refs





class FittingRoomAiService:

    def __init__(self) -> None:

        s = get_settings()

        self._gigachat = GigaChatClient(

            credentials=s.gigachat_credentials,

            model=s.gigachat_model,

            image_model=s.gigachat_image_model,

            scope=s.gigachat_scope,

            verify_ssl=s.gigachat_verify_ssl,

        )

        self._ollama_base = (s.ollama_base_url or "http://127.0.0.1:11434").rstrip("/")

        self._ollama_model = s.ollama_model or "llama3.2:1b"

        self._ollama_enabled = bool(s.ollama_enabled)



    async def ai_status(self) -> dict:

        g_ok, g_hint = await self._gigachat.check_available()

        s = get_settings()

        sketch_model = s.gigachat_image_model or s.gigachat_model

        if g_ok:

            sketch_hint = (

                f"Расстановка в вазах — GigaChat text2image (модель {sketch_model}), "

                "тот же ключ GIGACHAT_CREDENTIALS."

            )

        elif self._gigachat.is_configured():

            sketch_hint = "Расстановка в вазах: GigaChat не отвечает — проверьте ключ и GIGACHAT_VERIFY_SSL."

        else:

            sketch_hint = (

                "Расстановка в вазах: укажите GIGACHAT_CREDENTIALS (developers.sber.ru, Freemium)."

            )

        return {

            "gigachat": {

                "available": g_ok,

                "model": s.gigachat_model if g_ok else None,

                "hint": g_hint,

            },

            "bouquet_sketch": {

                "available": g_ok,

                "model": sketch_model if g_ok else None,

                "hint": sketch_hint,

            },

            "browser_cutout": {

                "available": True,

                "hint": "Вырезка фона в браузере — без ключей, модель кэшируется на ПК.",

            },

        }



    async def ollama_status(self) -> tuple[bool, str | None, str]:

        """Устаревший эндпоинт — для совместимости отражает GigaChat."""

        g_ok, g_hint = await self._gigachat.check_available()

        if g_ok:

            return True, get_settings().gigachat_model, g_hint

        return False, None, g_hint



    async def analyze_harmony(self, items: list[HarmonyItemIn]) -> dict:

        if items and self._gigachat.is_configured():

            text = await self._gigachat.chat(_harmony_prompt(items))

            if text:

                return {

                    "source": "gigachat",

                    "notes": [text],

                    "model": get_settings().gigachat_model,

                }

        if items and self._ollama_enabled:

            text = await self._ollama_harmony(items)

            if text:

                return {

                    "source": "ollama",

                    "notes": [text],

                    "model": self._ollama_model,

                }

        return {

            "source": "rules",

            "notes": _rules_notes(items),

            "model": None,

        }



    async def visualize_bouquet(

        self,

        items: list[VisualizeItemIn],

        *,

        prompt_override: str | None = None,

    ) -> dict:

        if not items:

            return {

                "source": "unavailable",

                "image_data_url": None,

                "hint": "Добавьте позиции на стол для расстановки в вазах.",

            }

        if not self._gigachat.is_configured():

            return {

                "source": "unavailable",

                "image_data_url": None,

                "hint": "Укажите GIGACHAT_CREDENTIALS в backend .env (developers.sber.ru).",

            }

        refs = await _load_reference_photos(items)
        prompt = (prompt_override or "").strip() or _visualize_prompt(items)
        image = await self._gigachat.generate_image(
            prompt,
            reference_photos=refs if refs else None,
        )

        if image:
            ref_note = (
                f" Учтено эталонных фото: {len(refs)}."
                if refs
                else " Фото каталога не переданы — только названия."
            )
            return {
                "source": "gigachat",
                "image_data_url": image,
                "hint": (
                    "Расстановка в вазах (GigaChat); оттенки по фото каталога."
                    + ref_note
                    + " Не заменяет поставку."
                ),
            }

        return {
            "source": "unavailable",
            "image_data_url": None,
            "hint": (
                "Не удалось сгенерировать расстановку. Проверьте лимит Freemium, "
                "доступность фото каталога или GIGACHAT_IMAGE_MODEL=GigaChat-2-Max."
            ),
        }



    async def _ollama_harmony(self, items: list[HarmonyItemIn]) -> str | None:

        ok, _, _ = await self._ollama_status_legacy()

        if not ok:

            return None

        try:

            async with httpx.AsyncClient(timeout=60.0) as client:

                r = await client.post(

                    f"{self._ollama_base}/api/generate",

                    json={

                        "model": self._ollama_model,

                        "prompt": _harmony_prompt(items),

                        "stream": False,

                        "options": {"temperature": 0.4, "num_predict": 280},

                    },

                )

            if r.status_code != 200:

                return None

            body = r.json()

            reply = (body.get("response") or "").strip()

            return reply[:1200] if reply else None

        except httpx.HTTPError:

            return None



    async def _ollama_status_legacy(self) -> tuple[bool, str | None, str]:

        if not self._ollama_enabled:

            return False, None, "Ollama отключена."

        try:

            async with httpx.AsyncClient(timeout=2.0) as client:

                r = await client.get(f"{self._ollama_base}/api/tags")

            if r.status_code != 200:

                return False, None, "Ollama не отвечает."

            data = r.json()

            names = [m.get("name", "") for m in data.get("models", [])]

            if not any(self._ollama_model.split(":")[0] in n for n in names):

                return False, self._ollama_model, f"Скачайте: ollama pull {self._ollama_model}"

            return True, self._ollama_model, "Ollama готова."

        except httpx.HTTPError:

            return False, None, "Ollama не запущена."

