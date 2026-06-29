"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { CharacteristicBadges } from "@/components/features/catalog/characteristic-badges";
import { ProductPhoto } from "@/components/features/catalog/product-photo";
import { ProductPromoBadges } from "@/components/features/catalog/product-promo-badges";
import { buttonVariants } from "@/components/ui/button";
import type { CatalogScope } from "@/lib/catalog/catalog-scope";
import { formatPriceRub, productCardMeta } from "@/lib/catalog/format";
import {
  isAtMaxPackQuantity,
  packagingHint,
  packingStockCap,
  productPackQuantity,
  stepPackQuantity,
} from "@/lib/catalog/packing";
import type { CatalogProduct } from "@/lib/catalog/types";
import { useRequireAuth } from "@/lib/auth/use-require-auth";
import { useCartStore } from "@/stores/cart";
import { cn } from "@/lib/utils";

const QTY_AUTO_CLOSE_MS = 2200;

type ProductCardProps = {
  product: CatalogProduct;
  scope?: CatalogScope;
  layout?: "grid" | "album";
};

export function ProductCard({
  product,
  scope = "in_stock",
  layout = "grid",
}: ProductCardProps) {
  const detailHref = `/catalog/${product.id}?scope=${scope}`;
  const linkId = product.link_id;
  const packQty = productPackQuantity(product);
  const cartLine = useCartStore((s) => s.lines.find((l) => l.linkId === linkId));
  const addLine = useCartStore((s) => s.addLine);
  const setLineQuantity = useCartStore((s) => s.setLineQuantity);
  const updateLineMeta = useCartStore((s) => s.updateLineMeta);
  const { loggedIn, requireAuth } = useRequireAuth("cart");

  const [qtyOpen, setQtyOpen] = useState(false);
  const [qty, setQty] = useState(packQty);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const metaLine = productCardMeta(product);
  const isPreorder = scope === "transit";
  const stockCap = packingStockCap(scope, product.stock_quantity);
  const canAdd = isPreorder || product.stock_quantity > 0;
  const displayQty = cartLine?.quantity ?? qty;
  const atMax = isAtMaxPackQuantity(displayQty, packQty, stockCap);

  const scheduleClose = useCallback(() => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
    }
    closeTimer.current = setTimeout(() => {
      setQtyOpen(false);
      setQty(packQty);
    }, QTY_AUTO_CLOSE_MS);
  }, [packQty]);

  useEffect(
    () => () => {
      if (closeTimer.current) {
        clearTimeout(closeTimer.current);
      }
    },
    [],
  );

  function addToCart(quantity: number) {
    if (quantity <= 0) {
      setLineQuantity(linkId, 0);
      return;
    }
    const payload = {
      linkId,
      productId: product.id,
      productName: product.name ?? "Товар",
      imageUrl: product.image_url,
      stockQuantity: product.stock_quantity ?? 0,
      quantity,
      packQuantity: packQty,
      priceRub: product.price_rub ?? 0,
      isPreorder,
    };
    if (cartLine) {
      setLineQuantity(linkId, quantity);
      updateLineMeta(linkId, {
        productId: product.id,
        imageUrl: product.image_url,
        stockQuantity: product.stock_quantity ?? 0,
        isPreorder,
      });
    } else {
      addLine(payload);
    }
  }

  function changeByPack(direction: -1 | 1) {
    const base = cartLine?.quantity ?? qty;
    const next = stepPackQuantity(base, direction, packQty, stockCap);
    if (next <= 0) {
      setLineQuantity(linkId, 0);
      setQtyOpen(false);
      setQty(packQty);
      return;
    }
    setQty(next);
    addToCart(next);
    scheduleClose();
  }

  function handleAddClick() {
    if (!canAdd) {
      return;
    }
    if (!requireAuth(detailHref, "cart")) {
      return;
    }
    setQtyOpen(true);
    if (!cartLine) {
      const first = stepPackQuantity(0, 1, packQty, stockCap);
      if (first > 0) {
        setQty(first);
        addToCart(first);
      }
    } else {
      setQty(cartLine.quantity);
    }
    scheduleClose();
  }

  return (
    <article
      className={cn(
        "catalog-card group flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-[var(--radius-lg)] border border-border bg-background",
        layout === "grid" ? "catalog-card--grid pb-2" : "catalog-card--album pb-2.5",
      )}
      data-testid="catalog-card"
    >
      <Link
        href={detailHref}
        className="photo-wrap relative block min-h-0 overflow-hidden border-b border-border bg-[color-mix(in_srgb,var(--surface)_90%,var(--background))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        aria-label={`Открыть товар: ${product.name ?? "Товар"}`}
        data-testid="catalog-product-photo-link"
      >
        <ProductPhoto
          src={product.image_url}
          alt=""
          sizes={
            layout === "album"
              ? "(max-width: 640px) 82vw, (max-width: 1024px) 32vw, 28vw"
              : "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 280px"
          }
          className={
            layout === "album"
              ? "object-cover object-center"
              : "object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          }
        />
        <ProductPromoBadges product={product} />
        <div className="pointer-events-none absolute bottom-2 left-2 right-2 z-10">
          <CharacteristicBadges
            product={product}
            size={layout === "album" ? "md" : "sm"}
          />
        </div>
        {product.in_transit || isPreorder ? (
          <span className="pointer-events-none absolute right-2 top-2 z-10 rounded-full border border-foreground bg-black/70 px-2 py-0.5 text-[11px] text-foreground">
            В пути
          </span>
        ) : null}
      </Link>
      <div
        className={cn(
          "card-content flex flex-col px-2.5 pb-2 pt-2",
          layout === "grid" ? "min-h-0 gap-1 shrink-0" : "min-h-0 shrink-0 gap-1",
        )}
      >
        <h3 className="title line-clamp-2 shrink-0 text-[13px] leading-snug">
          {product.name}
        </h3>
        <p
          className={cn(
            "meta line-clamp-1 shrink-0 leading-snug text-muted-foreground text-[11px]",
            layout === "grid" && "line-clamp-2",
          )}
        >
          {metaLine}
        </p>
        <p
          className={cn(
            "price shrink-0 font-semibold",
            layout === "album" ? "text-sm" : "text-[14px]",
          )}
        >
          {formatPriceRub(product.price_rub ?? 0)}
        </p>
        <div
          className={cn(
            "actions mt-auto grid w-full gap-1.5",
            qtyOpen ? "hidden" : "grid-cols-2",
          )}
        >
          <button
            type="button"
            className={cn(
              buttonVariants({ variant: "default" }),
              layout === "album" ? "card-btn min-h-8 text-xs" : "card-btn min-h-8 text-xs",
            )}
            disabled={!canAdd}
            onClick={handleAddClick}
            data-testid="catalog-add"
          >
            {loggedIn ? "Добавить" : "Войти"}
          </button>
          <Link
            href={detailHref}
            className={cn(
              buttonVariants({ variant: "outline" }),
              layout === "album"
                ? "card-btn min-h-8 text-center text-xs"
                : "card-btn min-h-8 text-center text-xs",
            )}
          >
            Подробнее
          </Link>
        </div>
        <div
          className={cn(
            "qty grid grid-cols-[auto_1fr_auto] items-center gap-1.5 rounded-[10px] border border-muted-foreground/60 bg-surface p-1.5",
            qtyOpen ? "grid" : "hidden",
          )}
          data-qty
        >
          <button
            type="button"
            className="qty-btn min-w-[30px] rounded-lg border border-muted-foreground/60 px-2 py-1 text-sm"
            aria-label="Убрать одну пачку"
            onClick={() => changeByPack(-1)}
          >
            −
          </button>
          <div className="qty-value text-center text-sm tabular-nums">
            <span>{qty}</span>
            <span className="block text-[10px] text-muted-foreground">
              {packagingHint(packQty)}
            </span>
          </div>
          <button
            type="button"
            className="qty-btn min-w-[30px] rounded-lg border border-muted-foreground/60 px-2 py-1 text-sm disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Добавить одну пачку"
            disabled={atMax}
            onClick={() => changeByPack(1)}
          >
            +
          </button>
        </div>
      </div>
    </article>
  );
}
