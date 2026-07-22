"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { authRequiredUrl } from "@/lib/auth/access";
import { useClientSession } from "@/lib/auth/use-client-session";
import { cn } from "@/lib/utils";

type GuestAwareNavLinkProps = {
  href: string;
  label: string;
  pathname: string;
  guestOnly?: boolean;
  guestReason?: "cart" | "profile" | "transit" | "default";
  className?: string;
  icon?: LucideIcon;
  iconClassName?: string;
  iconOnly?: boolean;
  badge?: number;
};

export function GuestAwareNavLink({
  href,
  label,
  pathname: _pathname,
  guestOnly = false,
  guestReason = "default",
  className,
  icon: Icon,
  iconClassName,
  iconOnly = false,
  badge,
}: GuestAwareNavLinkProps) {
  const { loggedIn } = useClientSession();
  const resolvedHref =
    guestOnly && !loggedIn
      ? authRequiredUrl(
          href,
          guestReason === "default" ? "cart" : guestReason,
        )
      : href;
  const showBadge = badge != null && badge > 0;
  const badgeLabel = showBadge ? (badge > 99 ? "99+" : String(badge)) : null;
  const ariaLabel =
    iconOnly && showBadge ? `${label}, ${badge} шт.` : iconOnly ? label : undefined;

  return (
    <Link
      href={resolvedHref}
      className={className}
      aria-label={ariaLabel}
      title={iconOnly ? label : undefined}
    >
      {Icon ? (
        <span className="relative inline-flex shrink-0">
          <Icon className={cn("size-4 shrink-0", iconClassName)} aria-hidden />
          {showBadge ? (
            <span
              className="absolute -right-1.5 -top-1.5 inline-flex min-h-[14px] min-w-[14px] items-center justify-center rounded-full bg-foreground px-1 text-[9px] font-semibold leading-none text-background tabular-nums"
              aria-hidden
            >
              {badgeLabel}
            </span>
          ) : null}
        </span>
      ) : null}
      {iconOnly ? (
        <span className="sr-only">{label}</span>
      ) : (
        <span>{label}</span>
      )}
    </Link>
  );
}
