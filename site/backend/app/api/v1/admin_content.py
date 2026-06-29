from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request, Response
from sqlalchemy.orm import Session

from app.api.dependencies.auth import require_staff_user
from app.api.exceptions import ApiException
from app.core.database import get_admin_db
from app.domain.user_context import CurrentUser
from app.schemas.admin_content import (
    AdminBanner,
    AdminBannerCreate,
    AdminBannerUpdate,
    AdminCategory,
    AdminCategoryCreate,
    AdminCategoryUpdate,
    AdminContentOverview,
    AdminFaqCreate,
    AdminFaqItem,
    AdminFaqUpdate,
    AdminProductCreate,
    AdminProductDetail,
    AdminProductImage,
    AdminProductImageOrderUpdate,
    AdminProductImagePatch,
    AdminProductListResponse,
    AdminProductUpdate,
    AdminSeasonalityPost,
    AdminSeasonalityPostCreate,
    AdminSeasonalityPostUpdate,
)
from app.services.admin_content_service import AdminContentError, AdminContentService

router = APIRouter(prefix="/admin/content", tags=["AdminContent"])


def _map_content_error(exc: AdminContentError) -> ApiException:
    status = 400
    if exc.subcode == "NOT_FOUND":
        status = 404
    elif exc.subcode in (
        "PRODUCT_NAME_TAKEN",
        "CATEGORY_NAME_TAKEN",
        "CATEGORY_NOT_EMPTY",
        "PACK_LOCKED",
    ):
        status = 409
    elif exc.subcode in (
        "IMAGE_INVALID",
        "IMAGE_LIMIT_REACHED",
        "IMAGE_ORDER_INVALID",
    ):
        status = 400
    elif exc.subcode == "CATEGORY_NOT_FOUND":
        status = 404
    return ApiException(status, "ADMIN_CONTENT_ERROR", exc.message, subcode=exc.subcode)


@router.get("/overview", response_model=AdminContentOverview)
def content_overview(
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> AdminContentOverview:
    return AdminContentOverview.model_validate(
        AdminContentService(db).overview(),
    )


@router.get("/products", response_model=AdminProductListResponse)
def list_products(
    q: str | None = None,
    category_id: UUID | None = None,
    has_photo: bool | None = None,
    is_active: bool | None = None,
    is_hit: bool | None = None,
    is_new: bool | None = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> AdminProductListResponse:
    data = AdminContentService(db).list_products(
        q=q,
        category_id=category_id,
        has_photo=has_photo,
        is_active=is_active,
        is_hit=is_hit,
        is_new=is_new,
        limit=limit,
        offset=offset,
    )
    return AdminProductListResponse.model_validate(data)


@router.post("/products", response_model=AdminProductDetail, status_code=201)
def create_product(
    body: AdminProductCreate,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> AdminProductDetail:
    try:
        data = AdminContentService(db).create_product(body, actor_id=staff.id)
        return AdminProductDetail.model_validate(data)
    except AdminContentError as exc:
        raise _map_content_error(exc) from exc


@router.get("/products/{product_id}", response_model=AdminProductDetail)
def get_product(
    product_id: UUID,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> AdminProductDetail:
    data = AdminContentService(db).get_product(product_id)
    if not data:
        raise ApiException(
            404,
            "ADMIN_CONTENT_ERROR",
            "Товар не найден",
            subcode="NOT_FOUND",
        )
    return AdminProductDetail.model_validate(data)


@router.patch("/products/{product_id}", response_model=AdminProductDetail)
def update_product(
    product_id: UUID,
    body: AdminProductUpdate,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> AdminProductDetail:
    try:
        data = AdminContentService(db).update_product(
            product_id,
            body,
            actor_id=staff.id,
        )
        return AdminProductDetail.model_validate(data)
    except AdminContentError as exc:
        raise _map_content_error(exc) from exc


@router.get("/products/{product_id}/images", response_model=list[AdminProductImage])
def list_product_images(
    product_id: UUID,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> list[AdminProductImage]:
    try:
        rows = AdminContentService(db).list_product_images(product_id)
        return [AdminProductImage.model_validate(r) for r in rows]
    except AdminContentError as exc:
        raise _map_content_error(exc) from exc


@router.post("/products/{product_id}/images", response_model=AdminProductImage, status_code=201)
async def upload_product_image(
    product_id: UUID,
    request: Request,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> AdminProductImage:
    content_type_header = request.headers.get("content-type", "")
    media_type = content_type_header.split(";")[0].strip().lower()

    if media_type == "multipart/form-data":
        try:
            form = await request.form()
        except Exception as exc:
            raise ApiException(
                400,
                "ADMIN_CONTENT_ERROR",
                "Для multipart установите пакет python-multipart на сервере",
                subcode="IMAGE_INVALID",
            ) from exc
        upload = form.get("file")
        if upload is None or not hasattr(upload, "read"):
            raise ApiException(
                400,
                "ADMIN_CONTENT_ERROR",
                "Поле file обязательно",
                subcode="IMAGE_INVALID",
            )
        data = await upload.read()
        file_content_type = getattr(upload, "content_type", None)
    elif media_type.startswith("image/"):
        data = await request.body()
        file_content_type = media_type
    else:
        raise ApiException(
            400,
            "ADMIN_CONTENT_ERROR",
            "Отправьте image/png, image/jpeg, image/webp или multipart/form-data",
            subcode="IMAGE_INVALID",
        )

    try:
        row = AdminContentService(db).upload_product_image(
            product_id,
            data=data,
            content_type=file_content_type,
            actor_id=staff.id,
        )
        return AdminProductImage.model_validate(row)
    except AdminContentError as exc:
        raise _map_content_error(exc) from exc


@router.patch(
    "/products/{product_id}/images/order",
    response_model=list[AdminProductImage],
)
def reorder_product_images(
    product_id: UUID,
    body: AdminProductImageOrderUpdate,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> list[AdminProductImage]:
    try:
        rows = AdminContentService(db).reorder_product_images(
            product_id,
            body.image_ids,
            actor_id=staff.id,
        )
        return [AdminProductImage.model_validate(r) for r in rows]
    except AdminContentError as exc:
        raise _map_content_error(exc) from exc


@router.patch(
    "/products/{product_id}/images/{image_id}",
    response_model=AdminProductImage,
)
def patch_product_image(
    product_id: UUID,
    image_id: UUID,
    body: AdminProductImagePatch,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> AdminProductImage:
    try:
        row = AdminContentService(db).patch_product_image(
            product_id,
            image_id,
            body,
            actor_id=staff.id,
        )
        return AdminProductImage.model_validate(row)
    except AdminContentError as exc:
        raise _map_content_error(exc) from exc


@router.delete("/products/{product_id}/images/{image_id}", status_code=204)
def delete_product_image(
    product_id: UUID,
    image_id: UUID,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> Response:
    try:
        AdminContentService(db).delete_product_image(
            product_id,
            image_id,
            actor_id=staff.id,
        )
        return Response(status_code=204)
    except AdminContentError as exc:
        raise _map_content_error(exc) from exc


@router.get("/categories", response_model=list[AdminCategory])
def list_categories(
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> list[AdminCategory]:
    rows = AdminContentService(db).list_categories()
    return [AdminCategory.model_validate(r) for r in rows]


@router.post("/categories", response_model=AdminCategory, status_code=201)
def create_category(
    body: AdminCategoryCreate,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> AdminCategory:
    try:
        data = AdminContentService(db).create_category(body, actor_id=staff.id)
        return AdminCategory.model_validate(data)
    except AdminContentError as exc:
        raise _map_content_error(exc) from exc


@router.patch("/categories/{category_id}", response_model=AdminCategory)
def update_category(
    category_id: UUID,
    body: AdminCategoryUpdate,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> AdminCategory:
    try:
        data = AdminContentService(db).update_category(
            category_id,
            body,
            actor_id=staff.id,
        )
        return AdminCategory.model_validate(data)
    except AdminContentError as exc:
        raise _map_content_error(exc) from exc


@router.delete("/categories/{category_id}", status_code=204)
def delete_category(
    category_id: UUID,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> Response:
    try:
        AdminContentService(db).delete_category(category_id, actor_id=staff.id)
        return Response(status_code=204)
    except AdminContentError as exc:
        raise _map_content_error(exc) from exc


@router.get("/faq", response_model=list[AdminFaqItem])
def list_faq(
    category: str | None = None,
    is_active: bool | None = None,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> list[AdminFaqItem]:
    rows = AdminContentService(db).list_faq(category=category, is_active=is_active)
    return [AdminFaqItem.model_validate(r) for r in rows]


@router.post("/faq", response_model=AdminFaqItem, status_code=201)
def create_faq(
    body: AdminFaqCreate,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> AdminFaqItem:
    try:
        data = AdminContentService(db).create_faq(body, actor_id=staff.id)
        return AdminFaqItem.model_validate(data)
    except AdminContentError as exc:
        raise _map_content_error(exc) from exc


@router.patch("/faq/{faq_id}", response_model=AdminFaqItem)
def update_faq(
    faq_id: UUID,
    body: AdminFaqUpdate,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> AdminFaqItem:
    try:
        data = AdminContentService(db).update_faq(faq_id, body, actor_id=staff.id)
        return AdminFaqItem.model_validate(data)
    except AdminContentError as exc:
        raise _map_content_error(exc) from exc


@router.delete("/faq/{faq_id}", status_code=204)
def delete_faq(
    faq_id: UUID,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> Response:
    try:
        AdminContentService(db).delete_faq(faq_id, actor_id=staff.id)
        return Response(status_code=204)
    except AdminContentError as exc:
        raise _map_content_error(exc) from exc


@router.get("/banners", response_model=list[AdminBanner])
def list_banners(
    is_active: bool | None = None,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> list[AdminBanner]:
    rows = AdminContentService(db).list_banners(is_active=is_active)
    return [AdminBanner.model_validate(r) for r in rows]


@router.post("/banners", response_model=AdminBanner, status_code=201)
def create_banner(
    body: AdminBannerCreate,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> AdminBanner:
    try:
        data = AdminContentService(db).create_banner(body, actor_id=staff.id)
        return AdminBanner.model_validate(data)
    except AdminContentError as exc:
        raise _map_content_error(exc) from exc


@router.patch("/banners/{banner_id}", response_model=AdminBanner)
def update_banner(
    banner_id: UUID,
    body: AdminBannerUpdate,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> AdminBanner:
    try:
        data = AdminContentService(db).update_banner(
            banner_id,
            body,
            actor_id=staff.id,
        )
        return AdminBanner.model_validate(data)
    except AdminContentError as exc:
        raise _map_content_error(exc) from exc


@router.delete("/banners/{banner_id}", status_code=204)
def delete_banner(
    banner_id: UUID,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> Response:
    try:
        AdminContentService(db).delete_banner(banner_id, actor_id=staff.id)
        return Response(status_code=204)
    except AdminContentError as exc:
        raise _map_content_error(exc) from exc


@router.get("/seasonality", response_model=list[AdminSeasonalityPost])
def list_seasonality_posts(
    is_active: bool | None = None,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> list[AdminSeasonalityPost]:
    rows = AdminContentService(db).list_seasonality_posts(is_active=is_active)
    return [AdminSeasonalityPost.model_validate(r) for r in rows]


@router.post("/seasonality", response_model=AdminSeasonalityPost, status_code=201)
def create_seasonality_post(
    body: AdminSeasonalityPostCreate,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> AdminSeasonalityPost:
    try:
        data = AdminContentService(db).create_seasonality_post(
            body,
            actor_id=staff.id,
        )
        return AdminSeasonalityPost.model_validate(data)
    except AdminContentError as exc:
        raise _map_content_error(exc) from exc


@router.patch("/seasonality/{post_id}", response_model=AdminSeasonalityPost)
def update_seasonality_post(
    post_id: UUID,
    body: AdminSeasonalityPostUpdate,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> AdminSeasonalityPost:
    try:
        data = AdminContentService(db).update_seasonality_post(
            post_id,
            body,
            actor_id=staff.id,
        )
        return AdminSeasonalityPost.model_validate(data)
    except AdminContentError as exc:
        raise _map_content_error(exc) from exc


@router.delete("/seasonality/{post_id}", status_code=204)
def delete_seasonality_post(
    post_id: UUID,
    staff: CurrentUser = Depends(require_staff_user),
    db: Session = Depends(get_admin_db),
) -> Response:
    try:
        AdminContentService(db).delete_seasonality_post(post_id, actor_id=staff.id)
        return Response(status_code=204)
    except AdminContentError as exc:
        raise _map_content_error(exc) from exc
