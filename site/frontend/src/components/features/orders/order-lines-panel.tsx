"use client";

import { formatRubAmount } from "@/lib/cart/format";
import type { OrderLine } from "@/lib/orders/api";
import { orderLineReactKey } from "@/lib/orders/order-lines-diff";
import { cn } from "@/lib/utils";

type OrderLinesPanelProps = {
  lines: OrderLine[];
};

export function OrderLinesPanel({ lines }: OrderLinesPanelProps) {
  if (lines.length === 0) {
    return (
      <p className="text-sm text-muted-foreground" data-testid="order-lines-empty">
        Состав заказа недоступен.
      </p>
    );
  }

  return (
    <div className="mt-3 pt-3 border-t border-border" data-testid="order-lines">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Состав заказа
      </p>
      <ul className="space-y-2">
        {lines.map((line, index) => (
          <li
            key={orderLineReactKey(line, index)}
            className={cn(
              "flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm",
              line.is_canceled && "opacity-70 line-through decoration-destructive/60",
              line.is_new && "rounded-md bg-emerald-500/10 px-2 py-1",
            )}
          >
            <span className="min-w-0">
              <span className="font-medium">{line.product_name}</span>
              {line.variant_label ? (
                <span className="text-muted-foreground"> · {line.variant_label}</span>
              ) : null}
              {line.is_preorder ? (
                <span className="text-muted-foreground"> · в пути</span>
              ) : null}
              {line.is_canceled ? (
                <span className="text-destructive"> · отменена</span>
              ) : null}
            </span>
            <span className="shrink-0 tabular-nums text-muted-foreground">
              <span className={cn(line.quantity_changed && "rounded bg-amber-500/20 px-1")}>
                {line.quantity}
              </span>{" "}
              ×{" "}
              <span className={cn(line.price_changed && "rounded bg-amber-500/20 px-1")}>
                {formatRubAmount(line.price_rub)}
              </span>
              <span className="ml-2 font-medium text-foreground">
                {formatRubAmount(line.line_total_rub)}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
