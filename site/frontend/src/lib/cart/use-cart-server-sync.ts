"use client";

import { useEffect, useRef } from "react";

import {
  mergeCartOnLogin,
  pushCartToServer,
} from "@/lib/cart/cart-server-sync";
import { useCartHydrated } from "@/lib/cart/use-cart-hydration";
import { useClientSession } from "@/lib/auth/use-client-session";
import { useCartStore } from "@/stores/cart";

const PUSH_DEBOUNCE_MS = 900;

/** Sync cart with server on login and debounced line changes. */
export function useCartServerSync(): void {
  const { loggedIn, ready } = useClientSession();
  const hydrated = useCartHydrated();
  const lines = useCartStore((s) => s.lines);
  const wasLoggedIn = useRef(false);

  useEffect(() => {
    if (!ready || !hydrated) {
      return;
    }
    if (loggedIn && !wasLoggedIn.current) {
      void mergeCartOnLogin().catch(() => {
        /* guest/offline — local cart remains */
      });
    } else {
      // Гость / уже залогинен: подтянуть актуальные цены/остатки из каталога.
      const linkIds = [
        ...new Set(useCartStore.getState().lines.map((l) => l.linkId).filter(Boolean)),
      ];
      if (linkIds.length > 0) {
        void useCartStore.getState().enrichLinesFromApi(linkIds);
      }
    }
    wasLoggedIn.current = loggedIn;
  }, [ready, hydrated, loggedIn]);

  useEffect(() => {
    if (!ready || !hydrated || !loggedIn) {
      return;
    }
    const timer = window.setTimeout(() => {
      void pushCartToServer(lines).catch(() => {
        /* silent — user keeps local cart */
      });
    }, PUSH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [ready, hydrated, loggedIn, lines]);
}
