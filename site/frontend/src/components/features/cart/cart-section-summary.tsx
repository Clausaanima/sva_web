"use client";

import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import {
  cartItemCount,
  cartSubtotalRub,
  formatRubAmount,
} from "@/lib/cart/format";
import {
  checkoutHref,
  checkoutScopeLabel,
  type CartCheckoutScope,
} from "@/lib/cart/split";
import type { CartLine } from "@/stores/cart";
import { cn } from "@/lib/utils";

type CartSectionSummaryProps = {
  scope: CartCheckoutScope;
  lines: CartLine[];
  className?: string;
};

export function CartSectionSummary({
  scope,
  lines,
  className,
}: CartSectionSummaryProps) {
  if (lines.length === 0) {
    return null;
  }

  const subtotal = cartSubtotalRub(lines);
  const count = cartItemCount(lines);

  return (
    <aside
      className={cn(
        "rounded-[var(--radius-lg)] border border-border bg-background/80 p-3",
        className,
      )}
      aria-label={scope === "transit" ? "Итог предзаказа" : "Итог заказа в наличии"}
    >
      <dl className="mb-3 flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <div>
          <dt className="text-muted-foreground">Позиций</dt>
          <dd className="tabular-nums font-medium">{count}</dd>
        </div>
        <div className="text-right">
          <dt className="text-muted-foreground">Сумма</dt>
          <dd className="text-base font-semibold tabular-nums">
            {formatRubAmount(subtotal)}
          </dd>
        </div>
      </dl>
      <Link
        href={checkoutHref(scope)}
        className={cn(buttonVariants(), "w-full justify-center")}
        data-testid={
          scope === "transit" ? "cart-checkout-transit" : "cart-checkout-stock"
        }
      >
        {checkoutScopeLabel(scope)}
      </Link>
    </aside>
  );
}
