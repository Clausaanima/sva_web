from __future__ import annotations

import base64
import re
import time
import uuid
from typing import Any

import httpx

_IMG_ID_RE = re.compile(r'img\s+src="([0-9a-f-]{36})"', re.I)

GIGACHAT_AUTH_URL = "https://ngw.devices.sberbank.ru:9443/api/v2/oauth"
GIGACHAT_API_URL = "https://gigachat.devices.sberbank.ru/api/v1"

_VISUALIZE_SYSTEM = (
    "Ты создаёшь изображение для B2B цветочной примерочной: срезки в одинаковых "
    "прозрачных вазах в ряд. Строго соблюдай эталонные фото и названия из каталога. "
    "Запрещено: менять оттенки относительно фото, добавлять цветы или гаммы не из списка, "
    "писать подписи/текст/водяные знаки на картинке, собирать букет."
)


class GigaChatClient:
    """OAuth + chat/completions (Freemium на developers.sber.ru)."""

    def __init__(
        self,
        *,
        credentials: str | None,
        model: str = "GigaChat",
        image_model: str | None = None,
        scope: str = "GIGACHAT_API_PERS",
        verify_ssl: bool = False,
    ) -> None:
        self._credentials = (credentials or "").strip() or None
        self._model = model
        self._image_model = (image_model or "").strip() or model
        self._scope = scope
        self._verify_ssl = verify_ssl
        self._access_token: str | None = None
        self._token_expires_at: float = 0.0

    def is_configured(self) -> bool:
        return self._credentials is not None

    async def check_available(self) -> tuple[bool, str]:
        if not self.is_configured():
            return (
                False,
                "GigaChat: укажите GIGACHAT_CREDENTIALS (ключ Authorization на developers.sber.ru, Freemium).",
            )
        try:
            await self._ensure_token()
            return (
                True,
                f"GigaChat готов — текстовый совет (модель {self._model}, бесплатный лимит токенов).",
            )
        except httpx.HTTPError as e:
            return False, f"GigaChat недоступен: {e}"
        except RuntimeError as e:
            return False, str(e)

    async def chat(self, user_message: str, *, max_tokens: int = 320) -> str | None:
        if not self.is_configured():
            return None
        token = await self._ensure_token()
        payload: dict[str, Any] = {
            "model": self._model,
            "messages": [{"role": "user", "content": user_message}],
            "temperature": 0.4,
            "max_tokens": max_tokens,
        }
        try:
            async with httpx.AsyncClient(verify=self._verify_ssl, timeout=90.0) as client:
                r = await client.post(
                    f"{GIGACHAT_API_URL}/chat/completions",
                    headers={"Authorization": f"Bearer {token}"},
                    json=payload,
                )
            if r.status_code != 200:
                return None
            data = r.json()
            choices = data.get("choices") or []
            if not choices:
                return None
            content = (choices[0].get("message") or {}).get("content") or ""
            text = str(content).strip()
            return text[:1200] if text else None
        except httpx.HTTPError:
            return None

    async def _upload_image(
        self,
        client: httpx.AsyncClient,
        token: str,
        data: bytes,
        filename: str,
        mime: str,
    ) -> str | None:
        r = await client.post(
            f"{GIGACHAT_API_URL}/files",
            headers={"Authorization": f"Bearer {token}"},
            files={"file": (filename, data, mime)},
            data={"purpose": "general"},
        )
        if r.status_code != 200:
            return None
        body = r.json()
        fid = body.get("id")
        return str(fid) if fid else None

    async def generate_image(
        self,
        draw_prompt: str,
        *,
        reference_photos: list[tuple[str, bytes, str]] | None = None,
    ) -> str | None:
        """text2image с эталонными фото каталога (до 8 шт. в отдельных сообщениях)."""
        if not self.is_configured():
            return None
        token = await self._ensure_token()
        messages: list[dict[str, Any]] = [
            {"role": "system", "content": _VISUALIZE_SYSTEM},
        ]
        refs = reference_photos or []
        try:
            async with httpx.AsyncClient(verify=self._verify_ssl, timeout=180.0) as client:
                for idx, (caption, img_bytes, mime) in enumerate(refs[:8], start=1):
                    ext = ".jpg" if "jpeg" in mime else ".png"
                    file_id = await self._upload_image(
                        client,
                        token,
                        img_bytes,
                        f"fitting-room-{idx}{ext}",
                        mime,
                    )
                    if not file_id:
                        continue
                    messages.append(
                        {
                            "role": "user",
                            "content": caption[:1500],
                            "attachments": [file_id],
                        }
                    )
                messages.append(
                    {
                        "role": "user",
                        "content": f"Нарисуй сцену строго по эталонам выше:\n{draw_prompt[:1800]}",
                    }
                )
                payload: dict[str, Any] = {
                    "model": self._image_model,
                    "messages": messages,
                    "function_call": "auto",
                }
                r = await client.post(
                    f"{GIGACHAT_API_URL}/chat/completions",
                    headers={"Authorization": f"Bearer {token}"},
                    json=payload,
                )
                if r.status_code != 200:
                    return None
                data = r.json()
                choices = data.get("choices") or []
                if not choices:
                    return None
                content = str((choices[0].get("message") or {}).get("content") or "")
                match = _IMG_ID_RE.search(content)
                if not match:
                    return None
                file_id = match.group(1)
                img_r = await client.get(
                    f"{GIGACHAT_API_URL}/files/{file_id}/content",
                    headers={"Authorization": f"Bearer {token}"},
                )
                if img_r.status_code != 200:
                    return None
                b64 = base64.b64encode(img_r.content).decode("ascii")
                return f"data:image/jpeg;base64,{b64}"
        except httpx.HTTPError:
            return None

    async def _ensure_token(self) -> str:
        if self._access_token and time.time() < self._token_expires_at - 30:
            return self._access_token
        if not self._credentials:
            raise RuntimeError("GigaChat не настроен")
        async with httpx.AsyncClient(verify=self._verify_ssl, timeout=30.0) as client:
            r = await client.post(
                GIGACHAT_AUTH_URL,
                headers={
                    "Content-Type": "application/x-www-form-urlencoded",
                    "Accept": "application/json",
                    "RqUID": str(uuid.uuid4()),
                    "Authorization": f"Basic {self._credentials}",
                },
                data={"scope": self._scope},
            )
        if r.status_code != 200:
            raise RuntimeError(
                f"GigaChat OAuth: HTTP {r.status_code}. "
                "Проверьте ключ и при необходимости GIGACHAT_VERIFY_SSL=false."
            )
        body = r.json()
        token = body.get("access_token")
        if not token:
            raise RuntimeError("GigaChat OAuth: нет access_token в ответе")
        expires_in = int(body.get("expires_in") or 1800)
        self._access_token = str(token)
        self._token_expires_at = time.time() + expires_in
        return self._access_token
