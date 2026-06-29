"""Seed summer seasonality post (one-off content)."""
from __future__ import annotations

import json
import sys
import uuid
from pathlib import Path

from sqlalchemy import create_engine, text

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import get_settings

FLOWER_LINKS: list[dict[str, str]] = [
    {"label": "Пионы", "href": "/catalog/9a070d12-4031-a3d3-6658-0870392e686e"},
    {"label": "Лизиантус", "href": "/catalog/7659dc7e-86ab-16a5-4726-447af82021a7"},
    {"label": "Гелиантусы", "href": "/catalog/8df8d721-ff4d-a59b-4dfd-15d3577ece37"},
    {"label": "Гидрангия", "href": "/catalog/5ba720be-7859-77a7-1fd3-7d1d52badb96"},
    {"label": "Дельфиниум", "href": "/catalog/0e5dd423-d590-390e-5405-c099dfd81b11"},
    {"label": "Вибурнум", "href": "/catalog/249cb1f2-25de-1e03-f704-f1168acf7f5e"},
    {"label": "Каллы", "href": "/catalog/a0674739-c3e4-36a0-8fdf-83a9383c09e9"},
    {"label": "Диантусы", "href": "/catalog/c1b0e0d5-bc63-edfc-3c06-d3fbf60893c3"},
    {"label": "Эремурус", "href": "/catalog/d3ec4830-5cfe-56f6-80a5-ac75b7546554"},
    {
        "label": "Розы европейских садовников",
        "href": "/catalog/f1000001-0001-4001-8001-000000000001",
    },
    {"label": "Эхинопс", "href": "/catalog?q=эхинопс"},
]

POST_TITLE = "Цветочная сезонность | актуальный апдейт от SVA Flora"
POST_EXCERPT = (
    "Летний сезон уверенно набирает обороты — делимся актуальными "
    "обновлениями по пионам, лизиантусу, гелиантусам, гидрангии и другим позициям."
)
POST_BODY = """Летний сезон уверенно набирает обороты, а вместе с ним расширяется и ассортимент самых ярких, фактурных и долгожданных позиций.
Рынок наполнен разнообразием форм, оттенков и текстур, а выбор становится по-настоящему впечатляющим.

Делимся актуальными обновлениями.

— Пионы

Пионы от фермеров Подмосковья входят в активную фазу сезона и продолжают набирать обороты.
При этом ассортимент пионов на голландском аукционе постепенно сокращается, что говорит о плавном завершении европейского сезона.

— Лизиантус

Южный лизиантус находится в самом разгаре сезона. В ассортименте представлена широкая цветовая гамма.

— Гелиантусы

Продолжает расширяться ассортимент гелиантусов. Особое внимание рекомендуем обратить на сорта Marley и Ziggi — яркие и эффектные.

— Гидрангия

Палитра гидрангий становится ещё шире. В ассортимент поступают долгожданные зелёные сорта Emerald, которые уже вызывают большой интерес.

— Дельфиниум

Продолжаем наслаждаться широчайшим ассортиментом дельфиниума от европейских садовников.

— Вибурнум

Сейчас наблюдается низкий сезон вибурнума, что отражается на его стоимости. При этом позиция остаётся доступной в ассортименте.

— Каллы

Начинает активно расширяться ассортимент калл — ожидаем всё больше интересных сортов и оттенков.

— Диантусы

Массово стартует сезон от нидерландских и бельгийских садовников. Благодаря увеличению объёмов поставок цены постепенно становятся более привлекательными.

— Эремурус

Сезон эремуруса находится на пике.

— Эхинопс

В ассортименте появился эхинопс.

— Розы европейских садовников

В самом разгаре сезон премиальных роз от нидерландских, бельгийских и немецких садовников.
Получаем лучшие сорта и самые актуальные новинки сезона.

Мы продолжаем внимательно отслеживать сезонность и оперативно обновлять ассортимент, чтобы вы могли работать с самыми актуальными и востребованными позициями.

С заботой и любовью,
SVA FLORA"""

IMAGE_URL = "/seasonality/summer-2026-update.png"


def main() -> None:
    engine = create_engine(get_settings().database_url)
    payload = json.dumps(FLOWER_LINKS, ensure_ascii=False)

    with engine.begin() as conn:
        existing = conn.execute(
            text("SELECT id FROM seasonality_posts WHERE title = :title LIMIT 1"),
            {"title": POST_TITLE},
        ).scalar()

        if existing:
            conn.execute(
                text(
                    """
                    UPDATE seasonality_posts SET
                      excerpt = :excerpt,
                      body = :body,
                      image_url = :image_url,
                      flower_links = CAST(:flower_links AS jsonb),
                      is_active = true,
                      sort_order = 0,
                      updated_at = NOW()
                    WHERE id = :id
                    """
                ),
                {
                    "id": str(existing),
                    "excerpt": POST_EXCERPT,
                    "body": POST_BODY,
                    "image_url": IMAGE_URL,
                    "flower_links": payload,
                },
            )
            print(f"Updated post {existing}")
            return

        post_id = uuid.uuid4()
        conn.execute(
            text(
                """
                INSERT INTO seasonality_posts (
                  id, title, excerpt, body, image_url, flower_links,
                  sort_order, is_active
                ) VALUES (
                  :id, :title, :excerpt, :body, :image_url,
                  CAST(:flower_links AS jsonb),
                  0, true
                )
                """
            ),
            {
                "id": str(post_id),
                "title": POST_TITLE,
                "excerpt": POST_EXCERPT,
                "body": POST_BODY,
                "image_url": IMAGE_URL,
                "flower_links": payload,
            },
        )
        print(f"Created post {post_id}")

    try:
        from app.cache.redis import purge_keys

        purge_keys("seasonality:*")
    except Exception:
        pass


if __name__ == "__main__":
    main()
