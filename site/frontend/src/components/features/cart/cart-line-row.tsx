"use client";

import Link from "next/link";
import { Trash2 } from "lucide-react";

import { ProductPhoto } from "@/components/features/catalog/product-photo";
import { cartLineDetailHref } from "@/lib/cart/line-detail";
import {
  cartLineOrderCap,
  cartLinePackQuantity,
  cartLineUnavailableLabel,
  isCartLineUnavailable,
} from "@/lib/cart/line-availability";
import { formatRubAmount, lineSubtotalRub } from "@/lib/cart/format";
import { formatPriceRub, formatStockCount } from "@/lib/catalog/format";
import {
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
  const packQty = cartLinePackQuantity(line);
  const unavailable = isCartLineUnavailable(line);
  const orderCap = cartLineOrderCap(line);
  const packs = packCount(line.quantity, packQty);
  const detailHref = cartLineDetailHref(line);
  const stockCap = unavailable ? 0 : orderCap;
  const atMax = unavailable || isAtMaxPackQuantity(line.quantity, packQty, stockCap);
  const strikeClass = unavailable
    ? "opacity-70 line-through decoration-muted-foreground/60"
    : undefined;

  function changeByPack(direction: -1 | 1) {
    const next = stepPackQuantity(line.quantity, direction, packQty, stockCap);
    if (next <= 0) {
      removeLine(line.linkId, line.transitId);
      return;
    }
    setLineQuantity(line.linkId, next, line.transitId);
  }

  const productInner = (
    <>
      <div
        className={cn(
          "photo-wrap relative h-20 w-20 shrink-0 overflow-hidden rounded-md bg-[#0a0a0a]",
          unavailable && "opacity-60",
        )}
      >
        <ProductPhoto src={line.imageUrl} alt="" sizes="80px" fit="cover" />
      </div>
      <div className={cn("min-w-0 flex-1", strikeClass)}>
        <h2 className="text-[15px] leading-snug">{line.productName}</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {formatPriceRub(line.priceRub)}
          {line.isPreorder ? " · предзаказ" : ""}
          {line.isPreorder && line.expectedArrivalDate
            ? ` · прибытие ${new Date(line.expectedArrivalDate.slice(0, 10)).toLocaleDateString("ru-RU")}`
            : null}
          {!line.isPreorder && line.stockQuantity != null
            ? ` · ${formatStockCount(line.stockQuantity)}`
            : null}
          {unavailable ? (
            <span className="text-destructive">{cartLineUnavailableLabel(line)}</span>
          ) : null}
          {" · "}
          {packagingHint(packQty)}
        </p>
      </div>
    </>
  );

  return (
    <article
      className="cart-line flex flex-col gap-3 py-3 sm:flex-row sm:items-center"
      data-testid="cart-line"
      data-unavailable={unavailable ? "true" : undefined}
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
        <div className="inline-flex items-center gap-1 rounded-[10px] bg-surface p-1">
          <button
            type="button"
            className="min-w-8 rounded-lg px-2 py-1 text-sm hover:bg-muted/60"
            aria-label="Убрать одну пачку"
            onClick={() => changeByPack(-1)}
          >
            −
          </button>
          <span
            className={cn(
              "min-w-12 text-center text-sm tabular-nums",
              strikeClass,
            )}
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
            className="min-w-8 rounded-lg px-2 py-1 text-sm hover:bg-muted/60 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Добавить одну пачку"
            disabled={atMax}
            onClick={() => changeByPack(1)}
          >
            +
          </button>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={cn("text-sm font-semibold tabular-nums", strikeClass)}
          >
            {formatRubAmount(lineSubtotalRub(line))}
          </span>
          <button
            type="button"
            className={cn(
              "inline-flex size-8 items-center justify-center rounded-lg",
              "text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground",
            )}
            aria-label="Удалить позицию"
            onClick={() => removeLine(line.linkId, line.transitId)}
            data-testid="cart-line-remove"
          >
            <Trash2 className="size-4" aria-hidden />
          </button>
        </div>
      </div>
    </article>
  );
}
