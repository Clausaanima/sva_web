"use client";

import { useEffect, useMemo } from "react";

import { CartEmpty } from "@/components/features/cart/cart-empty";
import { CartLineRow } from "@/components/features/cart/cart-line-row";
import { CartSummary } from "@/components/features/cart/cart-summary";
import { useCartHydrated } from "@/lib/cart/use-cart-hydration";
import { linesForCheckoutScope, type CartCheckoutScope } from "@/lib/cart/split";
import { useCartStore } from "@/stores/cart";

type CartViewProps = {
  scope: CartCheckoutScope;
};

export function CartView({ scope }: CartViewProps) {
  const hydrated = useCartHydrated();
  const allLines = useCartStore((s) => s.lines);
  const reconcileLines = useCartStore((s) => s.reconcileLines);
  const enrichLinesFromApi = useCartStore((s) => s.enrichLinesFromApi);
  const lines = linesForCheckoutScope(allLines, scope);
  const linkIdsKey = useMemo(
    () => lines.map((l) => l.linkId).sort().join(","),
    [lines],
  );
  const isStock = scope === "in_stock";

  useEffect(() => {
    if (!hydrated || lines.length === 0) {
      return;
    }
    reconcileLines();
    void enrichLinesFromApi(lines.map((l) => l.linkId));
  }, [hydrated, linkIdsKey, reconcileLines, enrichLinesFromApi, lines]);

  if (!hydrated) {
    return (
      <div className="px-1 py-8 text-sm text-muted-foreground" aria-busy="true">
        Загружаем корзину…
      </div>
    );
  }

  if (lines.length === 0) {
    return <CartEmpty scope={scope} />;
  }

  return (
    <div className="pb-36 lg:pb-8">
      <header className="mb-4">
        <p className="text-sm text-muted-foreground">
          {isStock
            ? "Со склада · отдельное оформление заказа"
            : "Предзаказ · отдельное оформление заказа"}
        </p>
      </header>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(280px,360px)] lg:items-start lg:gap-6">
        <section
          className="cart-section"
          data-testid={isStock ? "cart-section-stock" : "cart-section-transit"}
        >
          <ul className="flex flex-col gap-3" data-testid="cart-lines">
            {lines.map((line) => (
              <li key={line.linkId}>
                <CartLineRow line={line} />
              </li>
            ))}
          </ul>
        </section>

        <CartSummary
          lines={lines}
          scope={scope}
          className="hidden lg:sticky lg:top-[4.5rem] lg:block"
        />
      </div>

      <div className="fixed inset-x-2 bottom-20 z-30 rounded-[var(--radius-lg)] border border-border bg-background p-3 shadow-lg lg:hidden">
        <CartSummary lines={lines} scope={scope} className="border-0 p-0" />
      </div>
    </div>
  );
}
