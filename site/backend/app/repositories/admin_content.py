from __future__ import annotations

import hashlib
import json
import re
import uuid
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.orm import Session


class AdminContentRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def overview_metrics(self) -> dict:
        row = self._db.execute(
            text(
                """
                SELECT
                    (SELECT COUNT(*)::int FROM products) AS products_total,
                    (
                        SELECT COUNT(*)::int FROM products p
                        WHERE NOT EXISTS (
                            SELECT 1 FROM product_images pi WHERE pi.product_id = p.id
                        )
                    ) AS products_without_photo,
                    (
                        SELECT COUNT(*)::int FROM products WHERE NOT is_active
                    ) AS products_inactive,
                    (
                        SELECT COUNT(*)::int FROM faq WHERE NOT is_active
                    ) AS faq_inactive_count
                """
            ),
        ).mappings().one()
        return dict(row)

    def list_products(
        self,
        *,
        q: str | None = None,
        category_id: UUID | None = None,
        has_photo: bool | None = None,
        is_active: bool | None = None,
        is_hit: bool | None = None,
        is_new: bool | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[dict], int]:
        clauses = ["TRUE"]
        params: dict = {"lim": limit, "off": offset}
        if q and q.strip():
            clauses.append("p.name ILIKE :q")
            params["q"] = f"%{q.strip()}%"
        if category_id is not None:
            clauses.append("p.category_id = :category_id")
            params["category_id"] = str(category_id)
        if has_photo is True:
            clauses.append("COALESCE(img.photo_count, 0) > 0")
        elif has_photo is False:
            clauses.append("COALESCE(img.photo_count, 0) = 0")
        if is_active is not None:
            clauses.append("p.is_active = :is_active")
            params["is_active"] = is_active
        if is_hit is not None:
            clauses.append("p.is_hit = :is_hit")
            params["is_hit"] = is_hit
        if is_new is not None:
            clauses.append("p.is_new = :is_new")
            params["is_new"] = is_new
        where = " AND ".join(clauses)

        total = self._db.execute(
            text(
                f"""
                SELECT COUNT(*)::int
                FROM products p
                LEFT JOIN LATERAL (
                    SELECT COUNT(*)::int AS photo_count
                    FROM product_images pi
                    WHERE pi.product_id = p.id
                ) img ON true
                WHERE {where}
                """
            ),
            params,
        ).scalar_one()

        rows = self._db.execute(
            text(
                f"""
                SELECT
                    p.id,
                    p.external_id_1c,
                    p.name,
                    p.category_id,
                    c.name AS category_name,
                    COALESCE(NULLIF(p.pack_quantity, 0), 25)::int AS pack_quantity,
                    p.pack_type,
                    p.is_hit,
                    p.is_new,
                    p.is_seasonal,
                    p.is_active,
                    p.updated_at,
                    COALESCE(img.photo_count, 0)::int AS photo_count
                FROM products p
                LEFT JOIN categories c ON c.id = p.category_id
                LEFT JOIN LATERAL (
                    SELECT COUNT(*)::int AS photo_count
                    FROM product_images pi
                    WHERE pi.product_id = p.id
                ) img ON true
                WHERE {where}
                ORDER BY p.name
                LIMIT :lim OFFSET :off
                """
            ),
            params,
        ).mappings().all()
        return [dict(r) for r in rows], int(total)

    def get_product_row(self, product_id: UUID) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT
                    p.id,
                    p.external_id_1c,
                    p.name,
                    p.category_id,
                    c.name AS category_name,
                    p.color_name,
                    p.country,
                    p.description,
                    p.is_hit,
                    p.is_new,
                    p.is_seasonal,
                    p.is_active,
                    p.updated_at,
                    COALESCE(NULLIF(p.pack_quantity, 0), 25)::int AS pack_quantity,
                    p.pack_type,
                    COALESCE(img.photo_count, 0)::int AS photo_count,
                    main_img.image_path AS main_image_url
                FROM products p
                LEFT JOIN categories c ON c.id = p.category_id
                LEFT JOIN LATERAL (
                    SELECT COUNT(*)::int AS photo_count
                    FROM product_images pi
                    WHERE pi.product_id = p.id
                ) img ON true
                LEFT JOIN LATERAL (
                    SELECT pi.image_path
                    FROM product_images pi
                    WHERE pi.product_id = p.id
                    ORDER BY pi.is_main DESC, pi.sort_order ASC
                    LIMIT 1
                ) main_img ON true
                WHERE p.id = :pid
                """
            ),
            {"pid": str(product_id)},
        ).mappings().first()
        return dict(row) if row else None

    def list_product_variants(self, product_id: UUID) -> list[dict]:
        rows = self._db.execute(
            text(
                """
                SELECT
                    pcl.id AS link_id,
                    ch.growth_cm,
                    ch.size,
                    ch.weight_g,
                    COALESCE(pr.price_rub, 0)::float AS price_rub,
                    COALESCE(st.stock_quantity, 0)::int AS stock_quantity,
                    EXISTS (
                        SELECT 1 FROM product_transit pt
                        WHERE pt.link_id = pcl.id
                          AND pt.is_available_for_preorder
                    ) AS in_transit
                FROM product_characteristic_links pcl
                JOIN characteristics ch ON ch.id = pcl.characteristic_id
                LEFT JOIN LATERAL (
                    SELECT price_rub FROM product_prices
                    WHERE link_id = pcl.id
                    ORDER BY updated_at DESC NULLS LAST
                    LIMIT 1
                ) pr ON true
                LEFT JOIN LATERAL (
                    SELECT stock_quantity FROM product_stocks
                    WHERE link_id = pcl.id
                    ORDER BY updated_at DESC NULLS LAST
                    LIMIT 1
                ) st ON true
                WHERE pcl.product_id = :pid AND pcl.is_active
                ORDER BY ch.growth_cm NULLS LAST, ch.name
                """
            ),
            {"pid": str(product_id)},
        ).mappings().all()
        return [dict(r) for r in rows]

    def product_name_exists(self, name: str, *, exclude_id: UUID | None = None) -> bool:
        params: dict = {"name": name.strip()}
        extra = ""
        if exclude_id is not None:
            extra = " AND id <> :exclude_id"
            params["exclude_id"] = str(exclude_id)
        found = self._db.execute(
            text(f"SELECT 1 FROM products WHERE name = :name{extra} LIMIT 1"),
            params,
        ).first()
        return found is not None

    def get_category_name(self, category_id: UUID) -> str | None:
        row = self._db.execute(
            text("SELECT name FROM categories WHERE id = :id"),
            {"id": str(category_id)},
        ).first()
        return row[0] if row else None

    def insert_product(
        self,
        *,
        product_id: UUID,
        external_id_1c: str,
        name: str,
        category_id: UUID,
        pack_quantity: int,
        pack_type: str,
        color_name: str | None,
        country: str | None,
        description: str | None,
        is_hit: bool,
        is_new: bool,
        is_seasonal: bool,
    ) -> None:
        self._db.execute(
            text(
                """
                INSERT INTO products (
                    id, external_id_1c, name, category_id, color_name, country,
                    description, is_hit, is_new, is_seasonal,
                    pack_quantity, pack_type, is_active
                ) VALUES (
                    :id, :ext, :name, :cat, :color, :country,
                    :descr, :hit, :new, :seasonal,
                    :pack_q, :pack_t, true
                )
                """
            ),
            {
                "id": str(product_id),
                "ext": external_id_1c,
                "name": name,
                "cat": str(category_id),
                "color": color_name,
                "country": country,
                "descr": description,
                "hit": is_hit,
                "new": is_new,
                "seasonal": is_seasonal,
                "pack_q": pack_quantity,
                "pack_t": pack_type,
            },
        )

    def insert_minimal_variant(self, *, product_id: UUID, link_ext: str) -> None:
        char_ext = f"{link_ext}-std"
        char_id = _stable_uuid_str("cms-char", char_ext)
        link_id = _stable_uuid_str("cms-link", char_ext)
        self._db.execute(
            text(
                """
                INSERT INTO characteristics (id, external_id_1c, name, growth_cm, size)
                VALUES (:id, :ext, 'стандарт', NULL, NULL)
                ON CONFLICT (external_id_1c) DO UPDATE SET name = EXCLUDED.name
                """
            ),
            {"id": char_id, "ext": char_ext},
        )
        char_row = self._db.execute(
            text("SELECT id FROM characteristics WHERE external_id_1c = :ext"),
            {"ext": char_ext},
        ).first()
        if char_row:
            char_id = str(char_row[0])
        self._db.execute(
            text(
                """
                INSERT INTO product_characteristic_links (
                    id, product_id, characteristic_id, is_active
                ) VALUES (:lid, :pid, :cid, true)
                ON CONFLICT (product_id, characteristic_id) DO UPDATE SET is_active = true
                """
            ),
            {"lid": link_id, "pid": str(product_id), "cid": char_id},
        )
        link_row = self._db.execute(
            text(
                """
                SELECT id FROM product_characteristic_links
                WHERE product_id = :pid AND characteristic_id = :cid
                """
            ),
            {"pid": str(product_id), "cid": char_id},
        ).first()
        if not link_row:
            return
        link_id = str(link_row[0])
        self._db.execute(
            text(
                """
                INSERT INTO product_prices (link_id, price_rub, price_type)
                SELECT :lid, 0, 'Оптовая'
                WHERE NOT EXISTS (
                    SELECT 1 FROM product_prices WHERE link_id = :lid
                )
                """
            ),
            {"lid": link_id},
        )
        self._db.execute(
            text(
                """
                INSERT INTO product_stocks (link_id, stock_quantity)
                SELECT :lid, 0
                WHERE NOT EXISTS (
                    SELECT 1 FROM product_stocks WHERE link_id = :lid
                )
                """
            ),
            {"lid": link_id},
        )

    def update_product(self, product_id: UUID, fields: dict) -> bool:
        if not fields:
            return False
        allowed = {
            "name",
            "category_id",
            "color_name",
            "country",
            "description",
            "pack_quantity",
            "pack_type",
            "is_hit",
            "is_new",
            "is_seasonal",
            "is_active",
        }
        sets: list[str] = []
        params: dict = {"pid": str(product_id)}
        for key, value in fields.items():
            if key not in allowed:
                continue
            sets.append(f"{key} = :{key}")
            if key == "category_id" and value is not None:
                params[key] = str(value)
            else:
                params[key] = value
        if not sets:
            return False
        sets.append("updated_at = NOW()")
        sql = f"UPDATE products SET {', '.join(sets)} WHERE id = :pid"
        result = self._db.execute(text(sql), params)
        return result.rowcount > 0

    def bulk_update_products(self, product_ids: list[UUID], fields: dict) -> int:
        if not fields or not product_ids:
            return 0
        allowed = {
            "category_id",
            "is_hit",
            "is_new",
            "is_seasonal",
            "is_active",
        }
        sets: list[str] = []
        params: dict = {"ids": [str(pid) for pid in product_ids]}
        for key, value in fields.items():
            if key not in allowed:
                continue
            sets.append(f"{key} = :{key}")
            if key == "category_id" and value is not None:
                params[key] = str(value)
            else:
                params[key] = value
        if not sets:
            return 0
        sets.append("updated_at = NOW()")
        sql = (
            f"UPDATE products SET {', '.join(sets)} "
            "WHERE id = ANY(CAST(:ids AS uuid[]))"
        )
        result = self._db.execute(text(sql), params)
        return int(result.rowcount or 0)

    def bulk_update_faq(self, faq_ids: list[UUID], fields: dict) -> int:
        if not fields or not faq_ids:
            return 0
        allowed = {"category", "is_active"}
        sets: list[str] = []
        params: dict = {"ids": [str(fid) for fid in faq_ids]}
        for key, value in fields.items():
            if key not in allowed:
                continue
            sets.append(f"{key} = :{key}")
            params[key] = value
        if not sets:
            return 0
        sets.append("updated_at = NOW()")
        sql = f"UPDATE faq SET {', '.join(sets)} WHERE id = ANY(CAST(:ids AS uuid[]))"
        result = self._db.execute(text(sql), params)
        return int(result.rowcount or 0)

    def bulk_update_banners(self, banner_ids: list[UUID], fields: dict) -> int:
        if not fields or not banner_ids:
            return 0
        allowed = {"is_active"}
        sets: list[str] = []
        params: dict = {"ids": [str(bid) for bid in banner_ids]}
        for key, value in fields.items():
            if key not in allowed:
                continue
            sets.append(f"{key} = :{key}")
            params[key] = value
        if not sets:
            return 0
        sets.append("updated_at = NOW()")
        sql = (
            f"UPDATE banners SET {', '.join(sets)} "
            "WHERE id = ANY(CAST(:ids AS uuid[]))"
        )
        result = self._db.execute(text(sql), params)
        return int(result.rowcount or 0)

    def list_categories(self) -> list[dict]:
        rows = self._db.execute(
            text(
                """
                SELECT
                    c.id,
                    c.external_id_1c,
                    c.name,
                    c.sort_order,
                    c.is_active,
                    COUNT(p.id)::int AS product_count
                FROM categories c
                LEFT JOIN products p ON p.category_id = c.id
                GROUP BY c.id, c.external_id_1c, c.name, c.sort_order, c.is_active
                ORDER BY c.sort_order, c.name
                """
            ),
        ).mappings().all()
        return [dict(r) for r in rows]

    def get_category(self, category_id: UUID) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT
                    c.id,
                    c.external_id_1c,
                    c.name,
                    c.sort_order,
                    c.is_active,
                    COUNT(p.id)::int AS product_count
                FROM categories c
                LEFT JOIN products p ON p.category_id = c.id
                WHERE c.id = :id
                GROUP BY c.id, c.external_id_1c, c.name, c.sort_order, c.is_active
                """
            ),
            {"id": str(category_id)},
        ).mappings().first()
        return dict(row) if row else None

    def category_name_exists(self, name: str, *, exclude_id: UUID | None = None) -> bool:
        params: dict = {"name": name.strip()}
        extra = ""
        if exclude_id is not None:
            extra = " AND id <> :exclude_id"
            params["exclude_id"] = str(exclude_id)
        return (
            self._db.execute(
                text(f"SELECT 1 FROM categories WHERE name = :name{extra} LIMIT 1"),
                params,
            ).first()
            is not None
        )

    def next_category_sort_order(self) -> int:
        val = self._db.execute(
            text("SELECT COALESCE(MAX(sort_order), 0) + 1 FROM categories"),
        ).scalar_one()
        return int(val)

    def insert_category(
        self,
        *,
        category_id: UUID,
        external_id_1c: str,
        name: str,
        sort_order: int,
        is_active: bool,
    ) -> None:
        self._db.execute(
            text(
                """
                INSERT INTO categories (id, external_id_1c, name, sort_order, is_active)
                VALUES (:id, :ext, :name, :sort, :active)
                """
            ),
            {
                "id": str(category_id),
                "ext": external_id_1c,
                "name": name,
                "sort": sort_order,
                "active": is_active,
            },
        )

    def update_category(self, category_id: UUID, fields: dict) -> bool:
        if not fields:
            return False
        allowed = {"name", "sort_order", "is_active"}
        sets: list[str] = []
        params: dict = {"id": str(category_id)}
        for key, value in fields.items():
            if key not in allowed:
                continue
            sets.append(f"{key} = :{key}")
            params[key] = value
        if not sets:
            return False
        sql = f"UPDATE categories SET {', '.join(sets)} WHERE id = :id"
        result = self._db.execute(text(sql), params)
        return result.rowcount > 0

    def delete_category(self, category_id: UUID) -> bool:
        result = self._db.execute(
            text("DELETE FROM categories WHERE id = :id"),
            {"id": str(category_id)},
        )
        return result.rowcount > 0

    def list_faq(
        self,
        *,
        category: str | None = None,
        is_active: bool | None = None,
    ) -> list[dict]:
        clauses = ["TRUE"]
        params: dict = {}
        if category:
            clauses.append("category = :category")
            params["category"] = category
        if is_active is not None:
            clauses.append("is_active = :is_active")
            params["is_active"] = is_active
        where = " AND ".join(clauses)
        rows = self._db.execute(
            text(
                f"""
                SELECT id, category, question, answer, sort_order, is_active, updated_at
                FROM faq
                WHERE {where}
                ORDER BY category, sort_order, question
                """
            ),
            params,
        ).mappings().all()
        return [dict(r) for r in rows]

    def get_faq(self, faq_id: UUID) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT id, category, question, answer, sort_order, is_active, updated_at
                FROM faq WHERE id = :id
                """
            ),
            {"id": str(faq_id)},
        ).mappings().first()
        return dict(row) if row else None

    def insert_faq(
        self,
        *,
        faq_id: UUID,
        category: str,
        question: str,
        answer: str,
        sort_order: int,
        is_active: bool,
    ) -> None:
        self._db.execute(
            text(
                """
                INSERT INTO faq (id, category, question, answer, sort_order, is_active)
                VALUES (:id, :cat, :q, :a, :ord, :active)
                """
            ),
            {
                "id": str(faq_id),
                "cat": category,
                "q": question,
                "a": answer,
                "ord": sort_order,
                "active": is_active,
            },
        )

    def update_faq(self, faq_id: UUID, fields: dict) -> bool:
        if not fields:
            return False
        allowed = {"category", "question", "answer", "sort_order", "is_active"}
        sets: list[str] = []
        params: dict = {"id": str(faq_id)}
        for key, value in fields.items():
            if key not in allowed:
                continue
            sets.append(f"{key} = :{key}")
            params[key] = value
        if not sets:
            return False
        sets.append("updated_at = NOW()")
        sql = f"UPDATE faq SET {', '.join(sets)} WHERE id = :id"
        result = self._db.execute(text(sql), params)
        return result.rowcount > 0

    def delete_faq(self, faq_id: UUID) -> bool:
        result = self._db.execute(
            text("DELETE FROM faq WHERE id = :id"),
            {"id": str(faq_id)},
        )
        return result.rowcount > 0

    def count_product_images(self, product_id: UUID) -> int:
        return int(
            self._db.execute(
                text(
                    "SELECT COUNT(*)::int FROM product_images WHERE product_id = :pid"
                ),
                {"pid": str(product_id)},
            ).scalar_one(),
        )

    def list_product_images(self, product_id: UUID) -> list[dict]:
        rows = self._db.execute(
            text(
                """
                SELECT id, image_path, is_main, sort_order
                FROM product_images
                WHERE product_id = :pid
                ORDER BY is_main DESC, sort_order ASC, id
                """
            ),
            {"pid": str(product_id)},
        ).mappings().all()
        return [dict(r) for r in rows]

    def get_product_image(
        self,
        product_id: UUID,
        image_id: UUID,
    ) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT id, product_id, image_path, is_main, sort_order
                FROM product_images
                WHERE id = :iid AND product_id = :pid
                """
            ),
            {"iid": str(image_id), "pid": str(product_id)},
        ).mappings().first()
        return dict(row) if row else None

    def next_image_sort_order(self, product_id: UUID) -> int:
        val = self._db.execute(
            text(
                """
                SELECT COALESCE(MAX(sort_order), -1) + 1
                FROM product_images
                WHERE product_id = :pid
                """
            ),
            {"pid": str(product_id)},
        ).scalar_one()
        return int(val)

    def insert_product_image(
        self,
        *,
        image_id: UUID,
        product_id: UUID,
        image_path: str,
        is_main: bool,
        sort_order: int,
    ) -> None:
        self._db.execute(
            text(
                """
                INSERT INTO product_images (
                    id, product_id, image_path, is_main, sort_order
                ) VALUES (:id, :pid, :path, :main, :ord)
                """
            ),
            {
                "id": str(image_id),
                "pid": str(product_id),
                "path": image_path,
                "main": is_main,
                "ord": sort_order,
            },
        )

    def clear_main_flag(self, product_id: UUID, *, except_id: UUID | None = None) -> None:
        params: dict = {"pid": str(product_id)}
        extra = ""
        if except_id is not None:
            extra = " AND id <> :except_id"
            params["except_id"] = str(except_id)
        self._db.execute(
            text(
                f"""
                UPDATE product_images SET is_main = false
                WHERE product_id = :pid{extra}
                """
            ),
            params,
        )

    def update_product_image(
        self,
        product_id: UUID,
        image_id: UUID,
        *,
        is_main: bool | None = None,
        sort_order: int | None = None,
    ) -> bool:
        sets: list[str] = []
        params: dict = {"pid": str(product_id), "iid": str(image_id)}
        if is_main is not None:
            sets.append("is_main = :main")
            params["main"] = is_main
        if sort_order is not None:
            sets.append("sort_order = :ord")
            params["ord"] = sort_order
        if not sets:
            return False
        sql = f"""
            UPDATE product_images SET {', '.join(sets)}
            WHERE id = :iid AND product_id = :pid
        """
        result = self._db.execute(text(sql), params)
        return result.rowcount > 0

    def delete_product_image(self, product_id: UUID, image_id: UUID) -> str | None:
        row = self.get_product_image(product_id, image_id)
        if not row:
            return None
        self._db.execute(
            text("DELETE FROM product_images WHERE id = :iid AND product_id = :pid"),
            {"iid": str(image_id), "pid": str(product_id)},
        )
        return row["image_path"]

    def reorder_product_images(
        self,
        product_id: UUID,
        image_ids: list[UUID],
    ) -> bool:
        existing = self.list_product_images(product_id)
        existing_set = {str(row["id"]) for row in existing}
        if len(image_ids) != len(existing) or {str(i) for i in image_ids} != existing_set:
            return False
        for order, image_id in enumerate(image_ids):
            self._db.execute(
                text(
                    """
                    UPDATE product_images
                    SET sort_order = :ord
                    WHERE id = :iid AND product_id = :pid
                    """
                ),
                {"ord": order, "iid": str(image_id), "pid": str(product_id)},
            )
        return True

    def list_banners(self, *, is_active: bool | None = None) -> list[dict]:
        clauses = ["TRUE"]
        params: dict = {}
        if is_active is not None:
            clauses.append("is_active = :is_active")
            params["is_active"] = is_active
        where = " AND ".join(clauses)
        rows = self._db.execute(
            text(
                f"""
                SELECT
                    id, title, subtitle, image_url, link_url,
                    sort_order, is_active, valid_from, valid_to, updated_at
                FROM banners
                WHERE {where}
                ORDER BY sort_order, title
                """
            ),
            params,
        ).mappings().all()
        return [dict(r) for r in rows]

    def list_banners_public(self) -> list[dict]:
        rows = self._db.execute(
            text(
                """
                SELECT id, title, subtitle, image_url, link_url, sort_order
                FROM banners
                WHERE is_active
                  AND (valid_from IS NULL OR valid_from <= NOW())
                  AND (valid_to IS NULL OR valid_to >= NOW())
                ORDER BY sort_order, title
                """
            ),
        ).mappings().all()
        return [dict(r) for r in rows]

    def get_banner(self, banner_id: UUID) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT
                    id, title, subtitle, image_url, link_url,
                    sort_order, is_active, valid_from, valid_to, updated_at
                FROM banners
                WHERE id = :id
                """
            ),
            {"id": str(banner_id)},
        ).mappings().first()
        return dict(row) if row else None

    def next_banner_sort_order(self) -> int:
        val = self._db.execute(
            text("SELECT COALESCE(MAX(sort_order), -1) + 1 FROM banners"),
        ).scalar_one()
        return int(val)

    def insert_banner(
        self,
        *,
        banner_id: UUID,
        title: str,
        subtitle: str | None,
        image_url: str,
        link_url: str | None,
        sort_order: int,
        is_active: bool,
        valid_from,
        valid_to,
    ) -> None:
        self._db.execute(
            text(
                """
                INSERT INTO banners (
                    id, title, subtitle, image_url, link_url,
                    sort_order, is_active, valid_from, valid_to
                ) VALUES (
                    :id, :title, :subtitle, :image_url, :link_url,
                    :sort_order, :is_active, :valid_from, :valid_to
                )
                """
            ),
            {
                "id": str(banner_id),
                "title": title,
                "subtitle": subtitle,
                "image_url": image_url,
                "link_url": link_url,
                "sort_order": sort_order,
                "is_active": is_active,
                "valid_from": valid_from,
                "valid_to": valid_to,
            },
        )

    def update_banner(self, banner_id: UUID, fields: dict) -> bool:
        if not fields:
            return True
        sets = []
        params: dict = {"id": str(banner_id)}
        for key, value in fields.items():
            sets.append(f"{key} = :{key}")
            params[key] = value
        sets.append("updated_at = NOW()")
        result = self._db.execute(
            text(f"UPDATE banners SET {', '.join(sets)} WHERE id = :id"),
            params,
        )
        return result.rowcount > 0

    def delete_banner(self, banner_id: UUID) -> bool:
        result = self._db.execute(
            text("DELETE FROM banners WHERE id = :id"),
            {"id": str(banner_id)},
        )
        return result.rowcount > 0

    def count_home_stock_cards(self) -> int:
        val = self._db.execute(
            text("SELECT COUNT(*) FROM home_stock_cards"),
        ).scalar_one()
        return int(val)

    def list_home_stock_cards(self, *, is_active: bool | None = None) -> list[dict]:
        clauses = ["TRUE"]
        params: dict = {}
        if is_active is not None:
            clauses.append("is_active = :is_active")
            params["is_active"] = is_active
        where = " AND ".join(clauses)
        rows = self._db.execute(
            text(
                f"""
                SELECT
                    id, title, price_label, image_url, link_url,
                    sort_order, is_active, updated_at
                FROM home_stock_cards
                WHERE {where}
                ORDER BY sort_order, title
                """
            ),
            params,
        ).mappings().all()
        return [dict(r) for r in rows]

    def list_home_stock_cards_public(self, *, limit: int = 4) -> list[dict]:
        rows = self._db.execute(
            text(
                """
                SELECT id, title, price_label, image_url, link_url, sort_order
                FROM home_stock_cards
                WHERE is_active
                ORDER BY sort_order, title
                LIMIT :limit
                """
            ),
            {"limit": limit},
        ).mappings().all()
        return [dict(r) for r in rows]

    def get_home_stock_card(self, card_id: UUID) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT
                    id, title, price_label, image_url, link_url,
                    sort_order, is_active, updated_at
                FROM home_stock_cards
                WHERE id = :id
                """
            ),
            {"id": str(card_id)},
        ).mappings().first()
        return dict(row) if row else None

    def next_home_stock_sort_order(self) -> int:
        val = self._db.execute(
            text(
                "SELECT COALESCE(MAX(sort_order), -1) + 1 FROM home_stock_cards"
            ),
        ).scalar_one()
        return int(val)

    def insert_home_stock_card(
        self,
        *,
        card_id: UUID,
        title: str,
        price_label: str | None,
        image_url: str,
        link_url: str | None,
        sort_order: int,
        is_active: bool,
    ) -> None:
        self._db.execute(
            text(
                """
                INSERT INTO home_stock_cards (
                    id, title, price_label, image_url, link_url,
                    sort_order, is_active
                ) VALUES (
                    :id, :title, :price_label, :image_url, :link_url,
                    :sort_order, :is_active
                )
                """
            ),
            {
                "id": str(card_id),
                "title": title,
                "price_label": price_label,
                "image_url": image_url,
                "link_url": link_url,
                "sort_order": sort_order,
                "is_active": is_active,
            },
        )

    def update_home_stock_card(self, card_id: UUID, fields: dict) -> bool:
        if not fields:
            return True
        sets = []
        params: dict = {"id": str(card_id)}
        for key, value in fields.items():
            sets.append(f"{key} = :{key}")
            params[key] = value
        sets.append("updated_at = NOW()")
        result = self._db.execute(
            text(f"UPDATE home_stock_cards SET {', '.join(sets)} WHERE id = :id"),
            params,
        )
        return result.rowcount > 0

    def delete_home_stock_card(self, card_id: UUID) -> bool:
        result = self._db.execute(
            text("DELETE FROM home_stock_cards WHERE id = :id"),
            {"id": str(card_id)},
        )
        return result.rowcount > 0

    def _map_seasonality_row(self, row: dict) -> dict:
        data = dict(row)
        links = data.get("flower_links")
        if isinstance(links, str):
            links = json.loads(links)
        if not isinstance(links, list):
            links = []
        normalized: list[dict] = []
        for item in links:
            if not isinstance(item, dict):
                continue
            label = str(item.get("label") or "").strip()
            href = str(item.get("href") or "").strip()
            if label and href:
                normalized.append({"label": label, "href": href})
        data["flower_links"] = normalized
        section = str(data.get("section") or "season").strip()
        if section not in ("season", "supply", "trends"):
            section = "season"
        data["section"] = section
        return data

    def list_seasonality_posts(self, *, is_active: bool | None = None) -> list[dict]:
        clauses = ["TRUE"]
        params: dict = {}
        if is_active is not None:
            clauses.append("is_active = :is_active")
            params["is_active"] = is_active
        where = " AND ".join(clauses)
        rows = self._db.execute(
            text(
                f"""
                SELECT
                    id, title, excerpt, body, image_url, section, flower_links,
                    sort_order, is_active, valid_from, valid_to, updated_at
                FROM seasonality_posts
                WHERE {where}
                ORDER BY sort_order, title
                """
            ),
            params,
        ).mappings().all()
        return [self._map_seasonality_row(dict(r)) for r in rows]

    def list_seasonality_posts_public(self) -> list[dict]:
        rows = self._db.execute(
            text(
                """
                SELECT
                    id, title, excerpt, body, image_url, section, flower_links,
                    sort_order, valid_from, valid_to
                FROM seasonality_posts
                WHERE is_active
                  AND (valid_from IS NULL OR valid_from <= NOW())
                  AND (valid_to IS NULL OR valid_to >= NOW())
                ORDER BY sort_order, title
                """
            ),
        ).mappings().all()
        return [self._map_seasonality_row(dict(r)) for r in rows]

    def get_seasonality_post(self, post_id: UUID) -> dict | None:
        row = self._db.execute(
            text(
                """
                SELECT
                    id, title, excerpt, body, image_url, section, flower_links,
                    sort_order, is_active, valid_from, valid_to, updated_at
                FROM seasonality_posts
                WHERE id = :id
                """
            ),
            {"id": str(post_id)},
        ).mappings().first()
        return self._map_seasonality_row(dict(row)) if row else None

    def next_seasonality_sort_order(self) -> int:
        val = self._db.execute(
            text("SELECT COALESCE(MAX(sort_order), -1) + 1 FROM seasonality_posts"),
        ).scalar_one()
        return int(val)

    def insert_seasonality_post(
        self,
        *,
        post_id: UUID,
        title: str,
        excerpt: str | None,
        body: str | None,
        image_url: str,
        flower_links: list[dict],
        sort_order: int,
        is_active: bool,
        section: str,
        valid_from,
        valid_to,
    ) -> None:
        self._db.execute(
            text(
                """
                INSERT INTO seasonality_posts (
                    id, title, excerpt, body, image_url, flower_links,
                    sort_order, is_active, section, valid_from, valid_to
                ) VALUES (
                    :id, :title, :excerpt, :body, :image_url,
                    CAST(:flower_links AS jsonb),
                    :sort_order, :is_active, :section, :valid_from, :valid_to
                )
                """
            ),
            {
                "id": str(post_id),
                "title": title,
                "excerpt": excerpt,
                "body": body,
                "image_url": image_url,
                "flower_links": json.dumps(flower_links),
                "sort_order": sort_order,
                "is_active": is_active,
                "section": section,
                "valid_from": valid_from,
                "valid_to": valid_to,
            },
        )

    def update_seasonality_post(self, post_id: UUID, fields: dict) -> bool:
        if not fields:
            return True
        sets = []
        params: dict = {"id": str(post_id)}
        for key, value in fields.items():
            if key == "flower_links":
                sets.append("flower_links = CAST(:flower_links AS jsonb)")
                params["flower_links"] = json.dumps(value)
            else:
                sets.append(f"{key} = :{key}")
                params[key] = value
        sets.append("updated_at = NOW()")
        result = self._db.execute(
            text(f"UPDATE seasonality_posts SET {', '.join(sets)} WHERE id = :id"),
            params,
        )
        return result.rowcount > 0

    def delete_seasonality_post(self, post_id: UUID) -> bool:
        result = self._db.execute(
            text("DELETE FROM seasonality_posts WHERE id = :id"),
            {"id": str(post_id)},
        )
        return result.rowcount > 0

    def list_supply_schedule_days_public(self) -> list[dict]:
        rows = self._db.execute(
            text(
                """
                SELECT schedule_date, tags
                FROM supply_schedule_days
                ORDER BY schedule_date
                """
            ),
        ).mappings().all()
        result: list[dict] = []
        for row in rows:
            tags = row.get("tags")
            if isinstance(tags, str):
                tags = json.loads(tags)
            if not isinstance(tags, list):
                tags = []
            normalized = [str(t).strip() for t in tags if str(t).strip()]
            result.append(
                {
                    "date": row["schedule_date"],
                    "tags": normalized,
                },
            )
        return result

    def upsert_supply_schedule_day(self, schedule_date, tags: list[str]) -> None:
        payload = json.dumps([t.strip() for t in tags if t.strip()], ensure_ascii=False)
        self._db.execute(
            text(
                """
                INSERT INTO supply_schedule_days (schedule_date, tags)
                VALUES (:schedule_date, CAST(:tags AS jsonb))
                ON CONFLICT (schedule_date) DO UPDATE SET
                  tags = EXCLUDED.tags,
                  updated_at = NOW()
                """
            ),
            {"schedule_date": schedule_date, "tags": payload},
        )

    def delete_supply_schedule_day(self, schedule_date) -> bool:
        result = self._db.execute(
            text(
                """
                DELETE FROM supply_schedule_days
                WHERE schedule_date = :schedule_date
                """
            ),
            {"schedule_date": schedule_date},
        )
        return result.rowcount > 0


def slugify(text: str, max_len: int = 48) -> str:
    s = text.lower().strip()
    s = re.sub(r"[^\w\s-]", "", s, flags=re.UNICODE)
    s = re.sub(r"[-\s]+", "-", s).strip("-")
    if not s:
        s = "item"
    return s[:max_len]


def _stable_uuid_str(prefix: str, key: str) -> str:
    digest = hashlib.md5(f"{prefix}:{key}".encode()).hexdigest()  # noqa: S324 — не для крипто
    return str(uuid.UUID(digest))
