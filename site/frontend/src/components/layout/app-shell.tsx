import { Suspense } from "react";

import { OrderChangesBanner } from "@/components/features/orders/order-changes-banner";
import { CartToast } from "@/components/feedback/cart-toast";
import { SiteMaintenanceBanner } from "@/components/feedback/site-maintenance-banner";
import { CookieConsentBanner } from "@/components/legal/cookie-consent-banner";
import { BottomNav } from "@/components/layout/bottom-nav";
import { MobileLegalFootnote } from "@/components/layout/mobile-legal-footnote";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

function SiteHeaderFallback() {
  return (
    <header className="site-header" aria-hidden>
      <div className="site-header__inner min-h-[72px]" />
    </header>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-white pb-[4.75rem] md:pb-0">
      {/* Skip-link для скринридеров и клавиатурных пользователей */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[9999] focus:rounded focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:shadow-md focus:outline-none"
      >
        Перейти к содержимому
      </a>
      <Suspense fallback={<SiteHeaderFallback />}>
        <SiteHeader />
      </Suspense>
      <SiteMaintenanceBanner />
      <OrderChangesBanner />
      <main className="flex min-h-0 flex-1 flex-col" id="main-content">
        <div className="flex-1">{children}</div>
        <MobileLegalFootnote />
        <SiteFooter />
      </main>
      <CookieConsentBanner />
      <BottomNav />
      <CartToast />
    </div>
  );
}
