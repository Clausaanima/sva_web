"use client";

import { usePathname } from "next/navigation";

import { MAIN_NAV } from "@/config/navigation";
import { GuestAwareNavLink } from "@/components/layout/guest-aware-nav-link";
import { cn } from "@/lib/utils";

const GUEST_GATED: Record<string, "cart" | "profile"> = {
  "/cart": "cart",
  "/profile": "profile",
};

export function MainNav() {
  const pathname = usePathname();

  return (
    <nav className="main-nav hidden flex-wrap items-center justify-end gap-2 md:flex">
      {MAIN_NAV.map(({ href, label }) => (
        <GuestAwareNavLink
          key={href}
          href={href}
          label={label}
          pathname={pathname}
          guestOnly={href in GUEST_GATED}
          guestReason={GUEST_GATED[href]}
          className={cn(
            "inline-flex min-h-[34px] items-center rounded-full border px-3 py-1.5 text-[13.5px] transition-colors",
            pathname === href || pathname.startsWith(`${href}/`)
              ? "border-foreground text-foreground"
              : "border-muted-foreground/60 text-muted-foreground hover:border-foreground hover:text-foreground",
          )}
        />
      ))}
    </nav>
  );
}
