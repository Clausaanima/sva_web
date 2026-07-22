"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import {
  hasCookieConsentChoice,
  writeCookieConsent,
  type CookieConsentLevel,
} from "@/lib/legal/cookie-consent";
import { cn } from "@/lib/utils";

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(!hasCookieConsentChoice());
  }, []);

  function choose(level: CookieConsentLevel) {
    writeCookieConsent(level);
    setVisible(false);
  }

  if (!visible) {
    return null;
  }

  return (
    <div
      className="fixed inset-x-0 bottom-16 z-50 px-3 md:bottom-4 md:left-auto md:right-4 md:max-w-md md:px-0"
      role="dialog"
      aria-labelledby="cookie-consent-title"
      data-testid="cookie-consent-banner"
    >
      <div className="rounded-[var(--radius-lg)] border border-border bg-background p-4 shadow-lg">
        <p id="cookie-consent-title" className="mb-1 text-sm font-medium text-foreground">
          Файлы cookie и хранилище браузера
        </p>
        <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
          Для входа в кабинет и корзины мы используем необходимые cookie и localStorage. Яндекс.Метрика
          (если настроена на сервере) загружается только после «Принять». Подробнее —{" "}
          <Link href="/cookie" className="underline hover:text-foreground">
            политика cookie
          </Link>{" "}
          и{" "}
          <Link href="/privacy" className="underline hover:text-foreground">
            политика персональных данных
          </Link>
          .
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            className={cn(buttonVariants(), "w-full sm:flex-1")}
            data-testid="cookie-consent-accept"
            onClick={() => choose("all")}
          >
            Принять
          </button>
          <button
            type="button"
            className={cn(buttonVariants({ variant: "outline" }), "w-full sm:flex-1")}
            data-testid="cookie-consent-necessary"
            onClick={() => choose("necessary")}
          >
            Только необходимые
          </button>
        </div>
      </div>
    </div>
  );
}
