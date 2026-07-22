"use client";

import { usePathname } from "next/navigation";

import { GuestAwareNavLink } from "@/components/layout/guest-aware-nav-link";
import { cartItemCount } from "@/lib/cart/format";
import { useCartHydrated } from "@/lib/cart/use-cart-hydration";
import { MOBILE_NAV, isNavActive } from "@/config/navigation";
import { useCartStore } from "@/stores/cart";
import { cn } from "@/lib/utils";

export function BottomNav() {
  const pathname = usePathname();
  const hydrated = useCartHydrated();
  const lines = useCartStore((s) => s.lines);
  const cartCount = hydrated ? cartItemCount(lines) : 0;

  return (
    <nav
      className="mobile-bottom-nav fixed inset-x-0 bottom-0 z-40 flex gap-0 border-t border-[#e5e5e5] bg-white px-1 py-1.5 md:hidden"
      aria-label="Основная навигация"
    >
      {MOBILE_NAV.map(({ href, label, icon: Icon, guestOnly, guestReason }) => {
        const active = isNavActive(pathname, href);
        const badge = href === "/cart" ? cartCount : undefined;
        return (
          <GuestAwareNavLink
            key={href}
            href={href}
            label={label}
            pathname={pathname}
            guestOnly={guestOnly}
            guestReason={guestReason}
            icon={Icon}
            iconClassName="size-[18px]"
            badge={badge}
            className={cn(
              "inline-flex min-h-12 flex-1 flex-col items-center justify-center gap-1 px-1 text-[10px] uppercase tracking-[0.08em] transition-colors",
              active ? "is-active text-foreground" : "text-[#8a8a8a]",
            )}
          />
        );
      })}
    </nav>
  );
}
