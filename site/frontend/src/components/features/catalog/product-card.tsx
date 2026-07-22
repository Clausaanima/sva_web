"use client";

import Link from "next/link";

import { CatalogBuyBar } from "@/components/features/catalog/catalog-buy-bar";
import { CatalogTransitCta } from "@/components/features/catalog/catalog-transit-cta";
import { ProductPhoto } from "@/components/features/catalog/product-photo";
import { ProductPromoBadges } from "@/components/features/catalog/product-promo-badges";
import { useProductCardCart } from "@/components/features/catalog/use-product-card-cart";
import type { CatalogViewMode } from "@/lib/catalog/catalog-view-mode";
import type { CatalogScope } from "@/lib/catalog/catalog-scope";
import { formatArrivalShort } from "@/lib/catalog/arrival-date";
import { formatPriceRubShort, productCardMeta } from "@/lib/catalog/format";
import { packShortLabel } from "@/lib/catalog/packing";
import type { CatalogProduct } from "@/lib/catalog/types";
import { productNeedsVariantPick } from "@/lib/catalog/variant-display";
import { cn } from "@/lib/utils";

type ProductCardProps = {
  product: CatalogProduct;
  scope?: CatalogScope;
  viewMode?: CatalogViewMode;
  neededDate?: string | null;
  /** Eager-load фото для первых карточек above-the-fold */
  priorityPhoto?: boolean;
};

export function ProductCard({
  product,
  scope = "in_stock",
  viewMode = "grid",
  neededDate = null,
  priorityPhoto = false,
}: ProductCardProps) {
  const textMode = viewMode === "text";

  const {
    detailHref,
    packQty,
    canAdd,
    inCart,
    displayQty,
    atMax,
    cartLabel,
    changeByPack,
    commitCart,
    variantPicker,
    transitDirectAdd,
  } = useProductCardCart({ product, scope, neededDate });

  const metaLine = productCardMeta(product);
  const packTag = packShortLabel(packQty, product.pack_type);
  const arrivalBadge =
    scope === "transit" && product.earliest_arrival_date
      ? `с ${formatArrivalShort(product.earliest_arrival_date)}`
      : null;
  const needsPick = productNeedsVariantPick(product);
  const displayPrice =
    needsPick && product.min_price_rub != null
      ? product.min_price_rub
      : (product.price_rub ?? 0);
  const priceText = needsPick
    ? `от ${formatPriceRubShort(displayPrice)}`
    : formatPriceRubShort(displayPrice);

  return (
    <article
      className={cn("cat-card cat-card--c7", inCart && "is-in")}
      data-testid="catalog-card"
      data-product
    >
      <div className="cat-card-shell">
        {!textMode ? (
          <div className="cat-card-media">
            <Link
              href={detailHref}
              className="cat-card-photo"
              aria-label={`Открыть товар: ${product.name ?? "Товар"}`}
              data-testid="catalog-product-photo-link"
            >
              <ProductPhoto
                src={product.image_url}
                alt=""
                sizes={
                  viewMode === "list"
                    ? "(max-width: 640px) 40vw, 180px"
                    : "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 280px"
                }
                priority={priorityPhoto}
              />
              <ProductPromoBadges product={product} variant="card" />
              {arrivalBadge ? (
                <span className="cat-card-arrival" data-testid="catalog-card-arrival">
                  {arrivalBadge}
                </span>
              ) : null}
            </Link>
          </div>
        ) : null}
        <div className="cat-card-info">
          <div className="cat-card-row">
            <Link href={detailHref} className="cat-card-name">
              {product.name}
            </Link>
            <span className="cat-card-tag">{packTag}</span>
          </div>
          <div className="cat-card-row">
            <span className="cat-card-line">
              {textMode && arrivalBadge ? `${arrivalBadge} · ${metaLine}` : metaLine}
            </span>
            <span className="cat-card-price-line">
              {priceText}
            </span>
          </div>
          {scope !== "transit" || transitDirectAdd ? (
            <CatalogBuyBar
              displayQty={displayQty}
              cartLabel={cartLabel}
              canAdd={canAdd}
              atMax={atMax}
              onDec={() => changeByPack(-1)}
              onInc={() => changeByPack(1)}
              onCommit={commitCart}
            />
          ) : (
            <CatalogTransitCta href={detailHref} className="mt-2" />
          )}
        </div>
      </div>
      {variantPicker}
    </article>
  );
}
