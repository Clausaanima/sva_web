"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  ADMIN_NAV_GROUPS,
  flattenAdminNav,
  isAdminNavActive,
} from "@/lib/admin/nav";
import { useAdminStaff } from "@/lib/admin/staff-context";
import { logoutSession } from "@/lib/api/logout";
import { cn } from "@/lib/utils";
import { resetSessionCaches } from "@/lib/query/session-cache";

import { AdminGuard } from "./admin-guard";

function AdminSidebarNav({
  onNavigate,
  className,
}: {
  onNavigate?: () => void;
  className?: string;
}) {
  const pathname = usePathname();
  const { canManageContent, canManageB2BFull, canManagePlatform } = useAdminStaff();
  const groups = flattenAdminNav(
    ADMIN_NAV_GROUPS,
    canManageContent,
    canManageB2BFull,
    canManagePlatform,
  );

  return (
    <nav className={cn("space-y-5", className)} aria-label="Админ-навигация">
      {groups.map(({ group, items }) => (
        <div key={group.id}>
          <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {group.label}
          </p>
          <ul className="space-y-0.5">
            {items.map((item) => {
              const active = isAdminNavActive(pathname, item);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "block rounded-lg px-3 py-2 text-sm transition-colors",
                      active
                        ? "bg-primary/15 font-medium text-foreground"
                        : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                    )}
                    aria-current={active ? "page" : undefined}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function AdminFooterActions({ onNavigate }: { onNavigate?: () => void }) {
  const router = useRouter();

  async function logout() {
    await logoutSession();
    router.replace("/login?from=/admin");
    router.refresh();
  }

  return (
    <div className="space-y-1 border-t border-border pt-4">
      <Link
        href="/catalog"
        onClick={() => {
          resetSessionCaches();
          onNavigate?.();
        }}
        className="block rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted/50 hover:text-foreground"
      >
        На сайт
      </Link>
      <Button
        type="button"
        variant="ghost"
        className="h-auto w-full justify-start px-3 py-2 text-sm font-normal text-muted-foreground hover:text-foreground"
        onClick={() => {
          onNavigate?.();
          void logout();
        }}
      >
        Выйти
      </Button>
    </div>
  );
}

function isWideAdminRoute(pathname: string): boolean {
  return (
    pathname.startsWith("/admin/content/products") ||
    pathname.startsWith("/admin/content/banners") ||
    pathname.startsWith("/admin/content/home-stock") ||
    pathname.startsWith("/admin/content/seasonality") ||
    pathname.startsWith("/admin/content/supplies") ||
    pathname.startsWith("/admin/content/market-overview") ||
    pathname.startsWith("/admin/content/faq") ||
    pathname.startsWith("/admin/content/categories") ||
    pathname.startsWith("/admin/content/sync-1c") ||
    pathname.startsWith("/admin/clients") ||
    pathname.startsWith("/admin/managers") ||
    pathname.startsWith("/admin/sync-1c") ||
    pathname.startsWith("/admin/users") ||
    pathname.startsWith("/admin/platform")
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const wideMain = isWideAdminRoute(pathname);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  return (
    <AdminGuard>
      <div className="min-h-screen bg-background text-foreground">
        <div className="min-w-0 lg:flex">
          <aside className="hidden w-64 shrink-0 border-r border-border lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:px-4 lg:py-6">
            <Link href="/admin" className="mb-6 px-3 text-base font-semibold">
              SVA — админ
            </Link>
            <div className="flex-1 overflow-y-auto">
              <AdminSidebarNav />
            </div>
            <AdminFooterActions />
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 lg:hidden">
              <Link href="/admin" className="font-semibold">
                SVA — админ
              </Link>
              <Button
                type="button"
                variant="outline"
                className="h-9 px-3"
                aria-expanded={drawerOpen}
                aria-controls="admin-mobile-drawer"
                onClick={() => setDrawerOpen((v) => !v)}
              >
                Меню
              </Button>
            </header>

            {drawerOpen ? (
              <div className="fixed inset-0 z-40 lg:hidden">
                <button
                  type="button"
                  className="absolute inset-0 bg-black/40"
                  aria-label="Закрыть меню"
                  onClick={() => setDrawerOpen(false)}
                />
                <div
                  id="admin-mobile-drawer"
                  className="absolute inset-y-0 left-0 flex w-[min(18rem,85vw)] flex-col bg-background p-4 shadow-xl"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span className="font-semibold">Навигация</span>
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-8 px-2"
                      onClick={() => setDrawerOpen(false)}
                    >
                      Закрыть
                    </Button>
                  </div>
                  <div className="flex-1 overflow-y-auto">
                    <AdminSidebarNav onNavigate={() => setDrawerOpen(false)} />
                  </div>
                  <AdminFooterActions onNavigate={() => setDrawerOpen(false)} />
                </div>
              </div>
            ) : null}

            <main
              className={cn(
                "mx-auto w-full min-w-0 max-w-full flex-1 px-3 py-5 sm:px-4 sm:py-6",
                wideMain ? "max-w-none" : "max-w-7xl",
              )}
            >
              {children}
            </main>
          </div>
        </div>
      </div>
    </AdminGuard>
  );
}
