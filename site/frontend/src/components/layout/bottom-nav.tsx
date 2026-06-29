"use client";

import { usePathname } from "next/navigation";

import { MAIN_NAV } from "@/config/navigation";
import { GuestAwareNavLink } from "@/components/layout/guest-aware-nav-link";
import { isNavActive } from "@/config/navigation";
import { cn } from "@/lib/utils";

const GUEST_GATED: Record<string, "cart" | "profile"> = {
  "/cart": "cart",
  "/profile": "profile",
};

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="mobile-bottom-nav fixed inset-x-2.5 bottom-2.5 z-[45] flex gap-1.5 rounded-full border border-border bg-background p-1.5 md:hidden"
      aria-label="Основная навигация"
    >
      {MAIN_NAV.map(({ href, label, icon: Icon }) => {
        const active = isNavActive(pathname, href);
        return (
          <GuestAwareNavLink
            key={href}
            href={href}
            label={label}
            pathname={pathname}
            guestOnly={href in GUEST_GATED}
            guestReason={GUEST_GATED[href]}
            icon={Icon}
            iconClassName="size-4 shrink-0"
            className={cn(
              "inline-flex min-h-[34px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full border px-1 text-[11px] transition-colors",
              active
                ? "border-foreground text-foreground"
                : "border-muted-foreground/60 text-muted-foreground",
            )}
          />
        );
      })}
    </nav>
  );
}
