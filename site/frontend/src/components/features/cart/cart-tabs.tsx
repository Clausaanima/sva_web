"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cartHref, splitCartLines, type CartCheckoutScope } from "@/lib/cart/split";
import { useCartStore } from "@/stores/cart";
import { cn } from "@/lib/utils";

const TABS: { scope: CartCheckoutScope; label: string }[] = [
  { scope: "in_stock", label: "В наличии" },
  { scope: "transit", label: "В пути" },
];

function activeScope(pathname: string): CartCheckoutScope | null {
  if (pathname === "/cart/in-stock" || pathname.startsWith("/cart/in-stock/")) {
    return "in_stock";
  }
  if (pathname === "/cart/transit" || pathname.startsWith("/cart/transit/")) {
    return "transit";
  }
  return null;
}

export function CartTabs() {
  const pathname = usePathname();
  const lines = useCartStore((s) => s.lines);
  const { stockLines, transitLines } = splitCartLines(lines);
  const counts: Record<CartCheckoutScope, number> = {
    in_stock: stockLines.length,
    transit: transitLines.length,
  };
  const current = activeScope(pathname);

  return (
    <nav
      className="mb-4 flex rounded-full border border-muted-foreground/60 p-0.5 text-sm"
      aria-label="Раздел корзины"
      data-testid="cart-tabs"
    >
      {TABS.map(({ scope, label }) => {
        const count = counts[scope];
        const isActive = current === scope;
        return (
          <Link
            key={scope}
            href={cartHref(scope)}
            className={cn(
              "flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 transition-colors sm:flex-none sm:px-4",
              isActive
                ? "bg-surface text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
            data-testid={scope === "in_stock" ? "cart-tab-stock" : "cart-tab-transit"}
            aria-current={isActive ? "page" : undefined}
          >
            <span>{label}</span>
            {count > 0 ? (
              <span
                className={cn(
                  "inline-flex min-w-[1.25rem] justify-center rounded-full px-1.5 text-xs tabular-nums",
                  isActive
                    ? "bg-foreground/10 text-foreground"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {count}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
