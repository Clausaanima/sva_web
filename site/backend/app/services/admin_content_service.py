from __future__ import annotations

import hashlib
import uuid
from uuid import UUID

from sqlalchemy.orm import Session

from app.cache.redis import purge_keys
from app.repositories.admin_audit import AdminAuditRepository
from app.repositories.admin_content import (
    AdminContentRepository,
    pack_fields_editable,
    slugify,
    synced_from_1c,
)
from app.schemas.admin_content import (
    AdminBannerCreate,
    AdminBannerUpdate,
    AdminCategoryCreate,
    AdminCategoryUpdate,
    AdminFaqCreate,
    AdminFaqUpdate,
    AdminProductCreate,
    AdminProductImagePatch,
    AdminProductUpdate,
    AdminSeasonalityPostCreate,
    AdminSeasonalityPostUpdate,
)
from app.services.product_image_storage import (
    MAX_IMAGES_PER_PRODUCT,
    catalog_public_dir,
    delete_product_image_file,
    save_product_image,
    validate_image_upload,
)


class AdminContentError(Exception):
    def __init__(self, subcode: str, message: str) -> None:
        self.subcode = subcode
        self.message = message
        super().__init__(message)


def _stable_uuid(prefix: str, key: str) -> UUID:
    digest = hashlib.md5(f"{prefix}:{key}".encode()).hexdigest()
    return uuid.UUID(digest)


class AdminContentService:
    def __init__(self, db: Session) -> None:
        self._db = db
        self._repo = AdminContentRepository(db)
        self._audit = AdminAuditRepository(db)

    def _audit_content(
        self,
        *,
        actor_id: UUID,
        action: str,
        label: str,
        entity_id: UUID | None = None,
        extra: dict | None = None,
    ) -> None:
        meta = {"label": label}
        if entity_id is not None:
            meta["id"] = str(entity_id)
        if extra:
            meta.update(extra)
        self._audit.log(actor_staff_id=actor_id, action=action, meta=meta)

    def _purge_catalog_cache(self) -> None:
        try:
            purge_keys("catalog:facets:*")
        except Exception:
            pass

    def _purge_faq_cache(self) -> None:
        try:
            purge_keys("faq:*")
        except Exception:
            pass

    def _purge_banners_cache(self) -> None:
        try:
            purge_keys("banners:*")
        except Exception:
            pass

    def _purge_seasonality_cache(self) -> None:
        try:
            purge_keys("seasonality:*")
        except Exception:
            pass

    def _map_product_list_row(self, row: dict) -> dict:
        ext = row["external_id_1c"]
        photo_count = int(row.get("photo_count") or 0)
        return {
            **row,
            "has_photo": photo_count > 0,
            "photo_count": photo_count,
            "synced_from_1c": synced_from_1c(ext),
        }

    def _map_product_detail(self, row: dict) -> dict:
        ext = row["external_id_1c"]
        product_id = row["id"]
        variants = self._repo.list_product_variants(product_id)
        return {
            **self._map_product_list_row(row),
            "vase_life_days": None,
            "min_order_quantity": 1,
            "min_order_unit": "шт",
            "pack_fields_editable": pack_fields_editable(ext),
            "variants": variants,
            "main_image_url": row.get("main_image_url"),
        }

    def overview(self) -> dict:
        metrics = self._repo.overview_metrics()
        metrics["recent_audit"] = self._audit.list_content_recent()
        return metrics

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
    ) -> dict:
        rows, total = self._repo.list_products(
            q=q,
            category_id=category_id,
            has_photo=has_photo,
            is_active=is_active,
            is_hit=is_hit,
            is_new=is_new,
            limit=limit,
            offset=offset,
        )
        return {
            "items": [self._map_product_list_row(r) for r in rows],
            "total": total,
            "limit": limit,
            "offset": offset,
        }

    def get_product(self, product_id: UUID) -> dict | None:
        row = self._repo.get_product_row(product_id)
        if not row:
            return None
        return self._map_product_detail(row)

    def create_product(self, body: AdminProductCreate, *, actor_id: UUID) -> dict:
        if self._repo.product_name_exists(body.name):
            raise AdminContentError(
                "PRODUCT_NAME_TAKEN",
                "Товар с таким названием уже существует",
            )
        if not self._repo.get_category_name(body.category_id):
            raise AdminContentError("CATEGORY_NOT_FOUND", "Категория не найдена")

        cat_name = self._repo.get_category_name(body.category_id) or ""
        ext = f"cms-prod-{slugify(body.name)}-{slugify(cat_name)}"
        product_id = _stable_uuid("cms-product", ext)

        self._repo.insert_product(
            product_id=product_id,
            external_id_1c=ext,
            name=body.name.strip(),
            category_id=body.category_id,
            pack_quantity=body.pack_quantity,
            pack_type=body.pack_type,
            color_name=body.color_name,
            country=body.country,
            description=body.description,
            is_hit=body.is_hit,
            is_new=body.is_new,
            is_seasonal=body.is_seasonal,
        )
        self._repo.insert_minimal_variant(product_id=product_id, link_ext=ext)
        self._audit_content(
            actor_id=actor_id,
            action="content.product.create",
            label=body.name.strip(),
            entity_id=product_id,
        )
        self._db.commit()
        self._purge_catalog_cache()

        detail = self.get_product(product_id)
        assert detail is not None
        return detail

    def update_product(
        self,
        product_id: UUID,
        body: AdminProductUpdate,
        *,
        actor_id: UUID,
    ) -> dict:
        row = self._repo.get_product_row(product_id)
        if not row:
            raise AdminContentError("NOT_FOUND", "Товар не найден")

        fields = body.model_dump(exclude_unset=True)
        if "name" in fields and fields["name"]:
            if self._repo.product_name_exists(
                fields["name"],
                exclude_id=product_id,
            ):
                raise AdminContentError(
                    "PRODUCT_NAME_TAKEN",
                    "Товар с таким названием уже существует",
                )
            fields["name"] = fields["name"].strip()

        ext = row["external_id_1c"]
        if not pack_fields_editable(ext) and (
            "pack_quantity" in fields or "pack_type" in fields
        ):
            raise AdminContentError(
                "PACK_LOCKED",
                "Упаковка задаётся в 1С и не редактируется на сайте",
            )

        if "category_id" in fields and fields["category_id"] is not None:
            if not self._repo.get_category_name(fields["category_id"]):
                raise AdminContentError("CATEGORY_NOT_FOUND", "Категория не найдена")

        fields.pop("vase_life_days", None)
        if not self._repo.update_product(product_id, fields):
            if not fields:
                pass

        self._audit_content(
            actor_id=actor_id,
            action="content.product.update",
            label=fields.get("name") or row["name"],
            entity_id=product_id,
        )
        self._db.commit()
        self._purge_catalog_cache()

        detail = self.get_product(product_id)
        assert detail is not None
        return detail

    def list_categories(self) -> list[dict]:
        return self._repo.list_categories()

    def create_category(self, body: AdminCategoryCreate, *, actor_id: UUID) -> dict:
        if self._repo.category_name_exists(body.name):
            raise AdminContentError(
                "CATEGORY_NAME_TAKEN",
                "Категория с таким названием уже существует",
            )
        ext = f"cms-cat-{slugify(body.name)}"
        category_id = _stable_uuid("cms-category", ext)
        sort_order = (
            body.sort_order
            if body.sort_order is not None
            else self._repo.next_category_sort_order()
        )
        self._repo.insert_category(
            category_id=category_id,
            external_id_1c=ext,
            name=body.name.strip(),
            sort_order=sort_order,
            is_active=body.is_active,
        )
        self._audit_content(
            actor_id=actor_id,
            action="content.category.create",
            label=body.name.strip(),
            entity_id=category_id,
        )
        self._db.commit()
        self._purge_catalog_cache()
        cat = self._repo.get_category(category_id)
        assert cat is not None
        return cat

    def update_category(
        self,
        category_id: UUID,
        body: AdminCategoryUpdate,
        *,
        actor_id: UUID,
    ) -> dict:
        row = self._repo.get_category(category_id)
        if not row:
            raise AdminContentError("NOT_FOUND", "Категория не найдена")

        fields = body.model_dump(exclude_unset=True)
        if "name" in fields and fields["name"]:
            if self._repo.category_name_exists(
                fields["name"],
                exclude_id=category_id,
            ):
                raise AdminContentError(
                    "CATEGORY_NAME_TAKEN",
                    "Категория с таким названием уже существует",
                )
            fields["name"] = fields["name"].strip()

        self._repo.update_category(category_id, fields)
        self._audit_content(
            actor_id=actor_id,
            action="content.category.update",
            label=fields.get("name") or row["name"],
            entity_id=category_id,
        )
        self._db.commit()
        self._purge_catalog_cache()
        cat = self._repo.get_category(category_id)
        assert cat is not None
        return cat

    def delete_category(self, category_id: UUID, *, actor_id: UUID) -> None:
        row = self._repo.get_category(category_id)
        if not row:
            raise AdminContentError("NOT_FOUND", "Категория не найдена")
        if int(row.get("product_count") or 0) > 0:
            raise AdminContentError(
                "CATEGORY_NOT_EMPTY",
                "Нельзя удалить категорию с товарами",
            )
        self._repo.delete_category(category_id)
        self._audit_content(
            actor_id=actor_id,
            action="content.category.delete",
            label=row["name"],
            entity_id=category_id,
        )
        self._db.commit()
        self._purge_catalog_cache()

    def list_faq(
        self,
        *,
        category: str | None = None,
        is_active: bool | None = None,
    ) -> list[dict]:
        return self._repo.list_faq(category=category, is_active=is_active)

    def create_faq(self, body: AdminFaqCreate, *, actor_id: UUID) -> dict:
        faq_id = uuid.uuid4()
        self._repo.insert_faq(
            faq_id=faq_id,
            category=body.category.strip(),
            question=body.question.strip(),
            answer=body.answer.strip(),
            sort_order=body.sort_order,
            is_active=body.is_active,
        )
        self._audit_content(
            actor_id=actor_id,
            action="content.faq.create",
            label=body.question.strip()[:80],
            entity_id=faq_id,
        )
        self._db.commit()
        self._purge_faq_cache()
        item = self._repo.get_faq(faq_id)
        assert item is not None
        return item

    def update_faq(
        self,
        faq_id: UUID,
        body: AdminFaqUpdate,
        *,
        actor_id: UUID,
    ) -> dict:
        row = self._repo.get_faq(faq_id)
        if not row:
            raise AdminContentError("NOT_FOUND", "Вопрос не найден")

        fields = body.model_dump(exclude_unset=True)
        for key in ("category", "question", "answer"):
            if key in fields and isinstance(fields[key], str):
                fields[key] = fields[key].strip()

        self._repo.update_faq(faq_id, fields)
        self._audit_content(
            actor_id=actor_id,
            action="content.faq.update",
            label=fields.get("question") or row["question"],
            entity_id=faq_id,
        )
        self._db.commit()
        self._purge_faq_cache()
        item = self._repo.get_faq(faq_id)
        assert item is not None
        return item

    def delete_faq(self, faq_id: UUID, *, actor_id: UUID) -> None:
        row = self._repo.get_faq(faq_id)
        if not row:
            raise AdminContentError("NOT_FOUND", "Вопрос не найден")
        self._repo.delete_faq(faq_id)
        self._audit_content(
            actor_id=actor_id,
            action="content.faq.delete",
            label=row["question"],
            entity_id=faq_id,
        )
        self._db.commit()
        self._purge_faq_cache()

    def list_banners(self, *, is_active: bool | None = None) -> list[dict]:
        return self._repo.list_banners(is_active=is_active)

    def list_banners_public(self) -> list[dict]:
        return self._repo.list_banners_public()

    def create_banner(self, body: AdminBannerCreate, *, actor_id: UUID) -> dict:
        banner_id = uuid.uuid4()
        sort_order = (
            body.sort_order
            if body.sort_order is not None
            else self._repo.next_banner_sort_order()
        )
        self._repo.insert_banner(
            banner_id=banner_id,
            title=body.title.strip(),
            subtitle=body.subtitle.strip() if body.subtitle else None,
            image_url=body.image_url.strip(),
            link_url=body.link_url.strip() if body.link_url else None,
            sort_order=sort_order,
            is_active=body.is_active,
            valid_from=body.valid_from,
            valid_to=body.valid_to,
        )
        self._audit_content(
            actor_id=actor_id,
            action="content.banner.create",
            label=body.title.strip()[:80],
            entity_id=banner_id,
        )
        self._db.commit()
        self._purge_banners_cache()
        item = self._repo.get_banner(banner_id)
        assert item is not None
        return item

    def update_banner(
        self,
        banner_id: UUID,
        body: AdminBannerUpdate,
        *,
        actor_id: UUID,
    ) -> dict:
        row = self._repo.get_banner(banner_id)
        if not row:
            raise AdminContentError("NOT_FOUND", "Баннер не найден")

        fields = body.model_dump(exclude_unset=True)
        for key in ("title", "subtitle", "image_url", "link_url"):
            if key in fields and isinstance(fields[key], str):
                fields[key] = fields[key].strip() or (None if key != "title" else "")
        if "title" in fields and not fields["title"]:
            raise AdminContentError("BANNER_INVALID", "Заголовок не может быть пустым")

        self._repo.update_banner(banner_id, fields)
        self._audit_content(
            actor_id=actor_id,
            action="content.banner.update",
            label=fields.get("title") or row["title"],
            entity_id=banner_id,
        )
        self._db.commit()
        self._purge_banners_cache()
        item = self._repo.get_banner(banner_id)
        assert item is not None
        return item

    def delete_banner(self, banner_id: UUID, *, actor_id: UUID) -> None:
        row = self._repo.get_banner(banner_id)
        if not row:
            raise AdminContentError("NOT_FOUND", "Баннер не найден")
        self._repo.delete_banner(banner_id)
        self._audit_content(
            actor_id=actor_id,
            action="content.banner.delete",
            label=row["title"],
            entity_id=banner_id,
        )
        self._db.commit()
        self._purge_banners_cache()

    def _normalize_flower_links(self, links: list) -> list[dict]:
        normalized: list[dict] = []
        for item in links:
            if isinstance(item, dict):
                label = str(item.get("label") or "").strip()
                href = str(item.get("href") or "").strip()
            else:
                label = str(getattr(item, "label", "")).strip()
                href = str(getattr(item, "href", "")).strip()
            if label and href:
                normalized.append({"label": label, "href": href})
        return normalized

    def list_seasonality_posts(self, *, is_active: bool | None = None) -> list[dict]:
        return self._repo.list_seasonality_posts(is_active=is_active)

    def list_seasonality_posts_public(self) -> list[dict]:
        return self._repo.list_seasonality_posts_public()

    def create_seasonality_post(
        self,
        body: AdminSeasonalityPostCreate,
        *,
        actor_id: UUID,
    ) -> dict:
        post_id = uuid.uuid4()
        sort_order = (
            body.sort_order
            if body.sort_order is not None
            else self._repo.next_seasonality_sort_order()
        )
        flower_links = self._normalize_flower_links(body.flower_links)
        self._repo.insert_seasonality_post(
            post_id=post_id,
            title=body.title.strip(),
            excerpt=body.excerpt.strip() if body.excerpt else None,
            body=body.body.strip() if body.body else None,
            image_url=body.image_url.strip(),
            flower_links=flower_links,
            sort_order=sort_order,
            is_active=body.is_active,
            valid_from=body.valid_from,
            valid_to=body.valid_to,
        )
        self._audit_content(
            actor_id=actor_id,
            action="content.seasonality.create",
            label=body.title.strip()[:80],
            entity_id=post_id,
        )
        self._db.commit()
        self._purge_seasonality_cache()
        item = self._repo.get_seasonality_post(post_id)
        assert item is not None
        return item

    def update_seasonality_post(
        self,
        post_id: UUID,
        body: AdminSeasonalityPostUpdate,
        *,
        actor_id: UUID,
    ) -> dict:
        row = self._repo.get_seasonality_post(post_id)
        if not row:
            raise AdminContentError("NOT_FOUND", "Публикация не найдена")

        fields = body.model_dump(exclude_unset=True)
        for key in ("title", "excerpt", "body", "image_url"):
            if key in fields and isinstance(fields[key], str):
                fields[key] = fields[key].strip() or (None if key != "title" else "")
        if "title" in fields and not fields["title"]:
            raise AdminContentError(
                "SEASONALITY_INVALID",
                "Заголовок не может быть пустым",
            )
        if "flower_links" in fields and fields["flower_links"] is not None:
            fields["flower_links"] = self._normalize_flower_links(fields["flower_links"])

        self._repo.update_seasonality_post(post_id, fields)
        self._audit_content(
            actor_id=actor_id,
            action="content.seasonality.update",
            label=fields.get("title") or row["title"],
            entity_id=post_id,
        )
        self._db.commit()
        self._purge_seasonality_cache()
        item = self._repo.get_seasonality_post(post_id)
        assert item is not None
        return item

    def delete_seasonality_post(self, post_id: UUID, *, actor_id: UUID) -> None:
        row = self._repo.get_seasonality_post(post_id)
        if not row:
            raise AdminContentError("NOT_FOUND", "Публикация не найдена")
        self._repo.delete_seasonality_post(post_id)
        self._audit_content(
            actor_id=actor_id,
            action="content.seasonality.delete",
            label=row["title"],
            entity_id=post_id,
        )
        self._db.commit()
        self._purge_seasonality_cache()

    def list_product_images(self, product_id: UUID) -> list[dict]:
        if not self._repo.get_product_row(product_id):
            raise AdminContentError("NOT_FOUND", "Товар не найден")
        return self._repo.list_product_images(product_id)

    def upload_product_image(
        self,
        product_id: UUID,
        *,
        data: bytes,
        content_type: str | None,
        actor_id: UUID,
    ) -> dict:
        row = self._repo.get_product_row(product_id)
        if not row:
            raise AdminContentError("NOT_FOUND", "Товар не найден")

        count = self._repo.count_product_images(product_id)
        if count >= MAX_IMAGES_PER_PRODUCT:
            raise AdminContentError(
                "IMAGE_LIMIT_REACHED",
                f"Не больше {MAX_IMAGES_PER_PRODUCT} фото на товар",
            )

        try:
            ext = validate_image_upload(data, content_type)
        except ValueError as exc:
            raise AdminContentError("IMAGE_INVALID", str(exc)) from exc

        sort_order = self._repo.next_image_sort_order(product_id)
        is_main = count == 0
        image_id = uuid.uuid4()
        public_dir = catalog_public_dir()
        rel_path = save_product_image(
            product_id=str(product_id),
            sort_order=sort_order,
            ext=ext,
            data=data,
            public_dir=public_dir,
        )

        try:
            self._repo.insert_product_image(
                image_id=image_id,
                product_id=product_id,
                image_path=rel_path,
                is_main=is_main,
                sort_order=sort_order,
            )
            self._audit_content(
                actor_id=actor_id,
                action="content.image.upload",
                label=row["name"],
                entity_id=product_id,
                extra={"image_id": str(image_id)},
            )
            self._db.commit()
        except Exception:
            delete_product_image_file(rel_path, public_dir)
            raise

        self._purge_catalog_cache()
        image = self._repo.get_product_image(product_id, image_id)
        assert image is not None
        return image

    def reorder_product_images(
        self,
        product_id: UUID,
        image_ids: list[UUID],
        *,
        actor_id: UUID,
    ) -> list[dict]:
        if not self._repo.get_product_row(product_id):
            raise AdminContentError("NOT_FOUND", "Товар не найден")
        if not self._repo.reorder_product_images(product_id, image_ids):
            raise AdminContentError(
                "IMAGE_ORDER_INVALID",
                "Список id должен содержать все фото товара",
            )
        self._audit_content(
            actor_id=actor_id,
            action="content.image.reorder",
            label=str(product_id),
            entity_id=product_id,
        )
        self._db.commit()
        self._purge_catalog_cache()
        return self._repo.list_product_images(product_id)

    def patch_product_image(
        self,
        product_id: UUID,
        image_id: UUID,
        body: AdminProductImagePatch,
        *,
        actor_id: UUID,
    ) -> dict:
        if not self._repo.get_product_image(product_id, image_id):
            raise AdminContentError("NOT_FOUND", "Фото не найдено")

        if body.is_main is True:
            self._repo.clear_main_flag(product_id, except_id=image_id)
            self._repo.update_product_image(
                product_id,
                image_id,
                is_main=True,
            )
        elif body.is_main is False:
            self._repo.update_product_image(
                product_id,
                image_id,
                is_main=False,
            )

        self._audit_content(
            actor_id=actor_id,
            action="content.image.update",
            label=str(product_id),
            entity_id=product_id,
            extra={"image_id": str(image_id)},
        )
        self._db.commit()
        self._purge_catalog_cache()
        image = self._repo.get_product_image(product_id, image_id)
        assert image is not None
        return image

    def delete_product_image(
        self,
        product_id: UUID,
        image_id: UUID,
        *,
        actor_id: UUID,
    ) -> None:
        image_path = self._repo.delete_product_image(product_id, image_id)
        if not image_path:
            raise AdminContentError("NOT_FOUND", "Фото не найдено")

        public_dir = catalog_public_dir()
        delete_product_image_file(image_path, public_dir)

        remaining = self._repo.list_product_images(product_id)
        if remaining and not any(r.get("is_main") for r in remaining):
            first_id = remaining[0]["id"]
            fid = first_id if isinstance(first_id, UUID) else UUID(str(first_id))
            self._repo.clear_main_flag(product_id)
            self._repo.update_product_image(product_id, fid, is_main=True)

        row = self._repo.get_product_row(product_id)
        self._audit_content(
            actor_id=actor_id,
            action="content.image.delete",
            label=row["name"] if row else str(product_id),
            entity_id=product_id,
            extra={"image_id": str(image_id)},
        )
        self._db.commit()
        self._purge_catalog_cache()
