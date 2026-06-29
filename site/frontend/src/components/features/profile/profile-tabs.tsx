"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { cn } from "@/lib/utils";

export type ProfileTab =
  | "stats"
  | "account"
  | "clients"
  | "orders"
  | "faq"
  | "manager"
  | "survey"
  | "security";

const TABS: { id: ProfileTab; label: string }[] = [
  { id: "stats", label: "Сводка" },
  { id: "account", label: "Данные" },
  { id: "clients", label: "Контрагенты" },
  { id: "orders", label: "Заказы" },
  { id: "faq", label: "Помощь" },
  { id: "manager", label: "Менеджер" },
  { id: "survey", label: "Опрос" },
  { id: "security", label: "Безопасность" },
];

export function profileTabHref(tab: ProfileTab): string {
  if (tab === "stats") {
    return "/profile";
  }
  return `/profile?tab=${tab}`;
}

export function activeProfileTab(
  pathname: string,
  searchParams: URLSearchParams,
): ProfileTab {
  if (pathname.startsWith("/orders")) {
    return "orders";
  }
  const raw = searchParams.get("tab");
  if (
    raw === "account" ||
    raw === "clients" ||
    raw === "orders" ||
    raw === "faq" ||
    raw === "manager" ||
    raw === "survey" ||
    raw === "security"
  ) {
    return raw;
  }
  return "stats";
}

export function ProfileTabs() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = activeProfileTab(pathname, searchParams);

  return (
    <nav
      className="mb-4 flex gap-1 overflow-x-auto rounded-[var(--radius-lg)] border border-border p-1 text-sm"
      aria-label="Разделы кабинета"
      data-testid="profile-tabs"
    >
      {TABS.map(({ id, label }) => {
        const isActive = current === id;
        return (
          <Link
            key={id}
            href={profileTabHref(id)}
            className={cn(
              "shrink-0 rounded-md px-3 py-2 transition-colors",
              isActive
                ? "bg-surface text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
            aria-current={isActive ? "page" : undefined}
            data-testid={`profile-tab-${id}`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
