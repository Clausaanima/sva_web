"use client";

import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import {
  cartItemCount,
  cartSubtotalRub,
  formatRubAmount,
} from "@/lib/cart/format";
import { isCartLineUnavailable } from "@/lib/cart/line-availability";
import {
  checkoutHref,
  checkoutScopeLabel,
  type CartCheckoutScope,
} from "@/lib/cart/split";
import type { CartLine } from "@/stores/cart";
import { cn } from "@/lib/utils";

type CartSummaryProps = {
  lines: CartLine[];
  scope: CartCheckoutScope;
  className?: string;
};

export function CartSummary({ lines, scope, className }: CartSummaryProps) {
  const availableLines = lines.filter((line) => !isCartLineUnavailable(line));
  const hasUnavailable = availableLines.length !== lines.length;
  const subtotal = cartSubtotalRub(availableLines);
  const count = cartItemCount(availableLines);
  const canCheckout = availableLines.length > 0;

  return (
    <aside
      className={cn(
        "cart-summary p-4 lg:rounded-[var(--radius-lg)] lg:bg-surface/50",
        className,
      )}
      aria-label={scope === "transit" ? "Итог предзаказа" : "Итог заказа в наличии"}
    >
      <h2
        className="mb-4 text-lg font-normal"
        style={{ fontFamily: "var(--font-accent)" }}
      >
        Итого
      </h2>
      <dl className="space-y-2 text-sm">
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">Позиций</dt>
          <dd className="tabular-nums">{count}</dd>
        </div>
        <div className="flex justify-between gap-2 border-t border-border pt-2">
          <dt className="font-medium">Сумма</dt>
          <dd className="text-base font-semibold tabular-nums" data-testid="cart-total">
            {formatRubAmount(subtotal)}
          </dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-muted-foreground">
        Цены зафиксированы при добавлении в корзину.
        {scope === "transit" ? " Склад и «в пути» оформляются отдельными заказами." : null}
        {hasUnavailable
          ? " Недоступные позиции не войдут в заказ — удалите их или замените."
          : null}
      </p>
      <Link
        href={checkoutHref(scope)}
        className={cn(
          buttonVariants(),
          "mt-4 w-full justify-center",
          !canCheckout && "pointer-events-none opacity-50",
        )}
        aria-disabled={!canCheckout}
        tabIndex={canCheckout ? undefined : -1}
        data-testid={scope === "transit" ? "cart-checkout-transit" : "cart-checkout-stock"}
      >
        {checkoutScopeLabel(scope)}
      </Link>
    </aside>
  );
}
