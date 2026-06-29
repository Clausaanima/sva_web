"use client";

import Link from "next/link";
import { Trash2 } from "lucide-react";

import { ProductPhoto } from "@/components/features/catalog/product-photo";
import { cartLineDetailHref } from "@/lib/cart/line-detail";
import { formatRubAmount, lineSubtotalRub } from "@/lib/cart/format";
import { formatPriceRub, formatStockCount } from "@/lib/catalog/format";
import {
  DEFAULT_PACK_QUANTITY,
  isAtMaxPackQuantity,
  packCount,
  packagingHint,
  stepPackQuantity,
} from "@/lib/catalog/packing";
import type { CartLine } from "@/stores/cart";
import { useCartStore } from "@/stores/cart";
import { cn } from "@/lib/utils";

type CartLineRowProps = {
  line: CartLine;
};

export function CartLineRow({ line }: CartLineRowProps) {
  const setLineQuantity = useCartStore((s) => s.setLineQuantity);
  const removeLine = useCartStore((s) => s.removeLine);
  const packQty = line.packQuantity > 0 ? line.packQuantity : DEFAULT_PACK_QUANTITY;
  const packs = packCount(line.quantity, packQty);
  const detailHref = cartLineDetailHref(line);
  const stockCap = line.isPreorder ? undefined : line.stockQuantity;
  const atMax = isAtMaxPackQuantity(line.quantity, packQty, stockCap);

  function changeByPack(direction: -1 | 1) {
    const next = stepPackQuantity(line.quantity, direction, packQty, stockCap);
    if (next <= 0) {
      removeLine(line.linkId);
      return;
    }
    setLineQuantity(line.linkId, next);
  }

  const productInner = (
    <>
      <div className="photo-wrap relative h-20 w-20 shrink-0 overflow-hidden rounded-md border border-muted-foreground/60 bg-[#0a0a0a]">
        <ProductPhoto src={line.imageUrl} alt="" sizes="80px" fit="cover" />
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="text-[15px] leading-snug">{line.productName}</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {formatPriceRub(line.priceRub)}
          {line.isPreorder ? " · предзаказ" : ""}
          {!line.isPreorder && line.stockQuantity != null
            ? ` · ${formatStockCount(line.stockQuantity)}`
            : null}
          {" · "}
          {packagingHint(packQty)}
        </p>
      </div>
    </>
  );

  return (
    <article
      className="cart-line flex flex-col gap-3 rounded-[var(--radius-lg)] border border-border bg-background p-3 sm:flex-row sm:items-center"
      data-testid="cart-line"
    >
      {detailHref ? (
        <Link
          href={detailHref}
          className={cn(
            "flex min-w-0 flex-1 cursor-pointer gap-3 rounded-md",
            "hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          )}
          data-testid="cart-line-product-link"
        >
          {productInner}
        </Link>
      ) : (
        <div className="flex min-w-0 flex-1 gap-3">{productInner}</div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 sm:shrink-0 sm:flex-col sm:items-end">
        <div className="inline-flex items-center gap-1 rounded-[10px] border border-muted-foreground/60 bg-surface p-1">
          <button
            type="button"
            className="min-w-8 rounded-lg border border-muted-foreground/60 px-2 py-1 text-sm"
            aria-label="Убрать одну пачку"
            onClick={() => changeByPack(-1)}
          >
            −
          </button>
          <span
            className="min-w-12 text-center text-sm tabular-nums"
            data-testid="cart-line-qty"
          >
            {line.quantity}
            {packs >= 1 ? (
              <span className="block text-[10px] font-normal text-muted-foreground">
                {packs} пач.
              </span>
            ) : null}
          </span>
          <button
            type="button"
            className="min-w-8 rounded-lg border border-muted-foreground/60 px-2 py-1 text-sm disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Добавить одну пачку"
            disabled={atMax}
            onClick={() => changeByPack(1)}
          >
            +
          </button>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold tabular-nums">
            {formatRubAmount(lineSubtotalRub(line))}
          </span>
          <button
            type="button"
            className={cn(
              "inline-flex size-8 items-center justify-center rounded-lg border border-muted-foreground/60",
              "text-muted-foreground transition-colors hover:border-foreground hover:text-foreground",
            )}
            aria-label="Удалить позицию"
            onClick={() => removeLine(line.linkId)}
            data-testid="cart-line-remove"
          >
            <Trash2 className="size-4" aria-hidden />
          </button>
        </div>
      </div>
    </article>
  );
}
