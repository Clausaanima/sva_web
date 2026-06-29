"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { authRequiredUrl } from "@/lib/auth/access";
import { useClientSession } from "@/lib/auth/use-client-session";

type GuestAwareNavLinkProps = {
  href: string;
  label: string;
  pathname: string;
  guestOnly?: boolean;
  guestReason?: "cart" | "profile" | "transit" | "default";
  className?: string;
  icon?: LucideIcon;
  iconClassName?: string;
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
}: GuestAwareNavLinkProps) {
  const loggedIn = useClientSession();
  const resolvedHref =
    guestOnly && !loggedIn
      ? authRequiredUrl(
          href,
          guestReason === "default" ? "cart" : guestReason,
        )
      : href;

  return (
    <Link href={resolvedHref} className={className}>
      {Icon ? <Icon className={iconClassName} aria-hidden /> : null}
      <span>{label}</span>
    </Link>
  );
}
