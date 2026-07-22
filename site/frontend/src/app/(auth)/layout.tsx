import type { Metadata } from "next";

import { CookieConsentBanner } from "@/components/legal/cookie-consent-banner";
import { AuthShell } from "@/components/layout/auth-shell";
import { MobileLegalFootnote } from "@/components/layout/mobile-legal-footnote";
import { SiteFooter } from "@/components/layout/site-footer";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="auth-layout flex min-h-screen flex-col bg-background">
      <div className="auth-layout__main flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <AuthShell>{children}</AuthShell>
      </div>
      <MobileLegalFootnote />
      <SiteFooter />
      <CookieConsentBanner />
    </div>
  );
}
