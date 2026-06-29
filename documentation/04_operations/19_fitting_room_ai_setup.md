# Примерочная — настройка AI (РФ, бесплатные лимиты)



## 1. Локально в браузере (без ключей)



Кнопка **«AI: вырезать фон (локально)»** на `/fitting-room`.



| Что | Детали |

|-----|--------|

| Технология | `@imgly/background-removal` (ONNX в WebAssembly) |

| Куда качается | Кэш браузера на ПК (~25–40 МБ при первом запуске) |

| Сервер | Не нужен |



## 2. GigaChat (Сбер) — совет и расстановка в вазах



Один ключ на [developers.sber.ru](https://developers.sber.ru/) → GigaChat API → Freemium.



В `site/backend/.env`:



```env

GIGACHAT_CREDENTIALS=<Authorization key>

GIGACHAT_MODEL=GigaChat

# Для text2image (ряд ваз), если базовая модель не рисует:

# GIGACHAT_IMAGE_MODEL=GigaChat-2-Max

GIGACHAT_SCOPE=GIGACHAT_API_PERS

GIGACHAT_VERIFY_SSL=false

```



| Кнопка | API |

|--------|-----|

| **AI: совет по сочетанию** | `chat/completions` |

| **AI: расстановка в вазах** | `text2image` + эталонные фото каталога (название и гамма как в 1С); запрет смены оттенков |



Лимит Freemium: порядка **1 млн токенов в год** (генерация изображений тарифицируется отдельно — см. портал Сбера).



Fusion Brain / fusionbrain.ai **не используем** — сайт недоступен из РФ; картинка идёт через GigaChat text2image.



## 3. Ollama (опционально, запасной текст)



```env

OLLAMA_ENABLED=true

OLLAMA_BASE_URL=http://127.0.0.1:11434

OLLAMA_MODEL=llama3.2:1b

```



## 4. Проверка



```text

GET  /api/v1/fitting-room/ai/status

POST /api/v1/fitting-room/ai/harmony

POST /api/v1/fitting-room/ai/visualize

```



На `/fitting-room` после `.env`: `gigachat.available` и `bouquet_sketch.available` → `true`.

