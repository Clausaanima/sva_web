"use client";

import Link from "next/link";

import { ProductPhoto } from "@/components/features/catalog/product-photo";
import { buttonVariants } from "@/components/ui/button";
import { formatPriceRub, productCardMeta, productTags } from "@/lib/catalog/format";
import {
  packingStockCap,
  productPackQuantity,
  stepPackQuantity,
} from "@/lib/catalog/packing";
import { useRequireAuth } from "@/lib/auth/use-require-auth";
import { useCartStore } from "@/stores/cart";
import type { CatalogScope } from "@/lib/catalog/catalog-scope";
import type { CatalogProduct } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

type ProductListRowProps = {
  product: CatalogProduct;
  scope: CatalogScope;
};

export function ProductListRow({ product, scope }: ProductListRowProps) {
  const tags = productTags(product);
  const metaLine = productCardMeta(product);
  const detailHref = `/catalog/${product.id}?scope=${scope}`;
  const isPreorder = scope === "transit";
  const stockCap = packingStockCap(scope, product.stock_quantity);
  const canAdd = isPreorder || (product.stock_quantity ?? 0) > 0;
  const packQty = productPackQuantity(product);
  const addLine = useCartStore((s) => s.addLine);
  const { loggedIn, requireAuth } = useRequireAuth("cart");

  function handleAdd() {
    if (!canAdd) {
      return;
    }
    if (!requireAuth(detailHref, "cart")) {
      return;
    }
    const qty = stepPackQuantity(0, 1, packQty, stockCap);
    if (qty <= 0) {
      return;
    }
    addLine({
      linkId: product.link_id,
      productId: product.id,
      productName: product.name ?? "Товар",
      imageUrl: product.image_url,
      stockQuantity: product.stock_quantity ?? 0,
      quantity: qty,
      packQuantity: packQty,
      priceRub: product.price_rub ?? 0,
      isPreorder,
    });
  }

  return (
    <article
      className="flex gap-3 rounded-[var(--radius-lg)] border border-border bg-background p-3"
      data-testid="catalog-list-row"
    >
      <Link
        href={detailHref}
        className="relative h-24 w-20 shrink-0 overflow-hidden rounded-md border border-muted-foreground/60 bg-[color-mix(in_srgb,var(--surface)_90%,var(--background))]"
        aria-label={`Открыть товар: ${product.name ?? "Товар"}`}
        data-testid="catalog-product-photo-link"
      >
        <ProductPhoto
          src={product.image_url}
          alt={product.name ?? "Товар"}
          sizes="80px"
        />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap gap-1">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex rounded-full border border-muted-foreground/60 px-1.5 py-0.5 text-[10px] text-muted-foreground"
            >
              {tag}
            </span>
          ))}
        </div>
        <h3 className="text-[15px] leading-snug">
          <Link href={detailHref} className="hover:underline">
            {product.name}
          </Link>
        </h3>
        <p className="mt-0.5 text-xs text-muted-foreground">{metaLine}</p>
        <p className="mt-1 text-sm font-semibold">
          {formatPriceRub(product.price_rub ?? 0)}
        </p>
      </div>
      <div className="flex shrink-0 flex-col justify-center gap-2">
        {canAdd ? (
          <button
            type="button"
            className={cn(buttonVariants({ variant: "default", size: "sm" }), "text-xs")}
            onClick={handleAdd}
          >
            {loggedIn ? "Добавить" : "Войти"}
          </button>
        ) : null}
        <Link
          href={detailHref}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "text-xs")}
        >
          Подробнее
        </Link>
      </div>
    </article>
  );
}
