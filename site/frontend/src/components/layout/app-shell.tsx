import Link from "next/link";

import { SvaFloraLogo } from "@/components/brand/sva-flora-logo";
import { CookieConsentBanner } from "@/components/legal/cookie-consent-banner";
import { BottomNav } from "@/components/layout/bottom-nav";
import { MainNav } from "@/components/layout/main-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background pb-20 md:pb-0">
      <header className="top-nav sticky top-0 z-40 flex items-center justify-between gap-3 border border-border bg-background px-3.5 py-3 md:px-4">
        <Link href="/" className="shrink-0" aria-label="SVA Flora — главная">
          <SvaFloraLogo width={120} height={32} className="h-8 max-w-[140px]" priority />
        </Link>
        <div className="flex items-center gap-2">
          <MainNav />
          <ThemeToggle />
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </div>
      <CookieConsentBanner />
      <BottomNav />
    </div>
  );
}
