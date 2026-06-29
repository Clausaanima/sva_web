"use client";

import { useEffect, useState } from "react";

import { useCartStore } from "@/stores/cart";

/** True after zustand persist restored cart from localStorage. */
export function useCartHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const persistApi = useCartStore.persist;
    if (!persistApi) {
      setHydrated(true);
      return;
    }
    if (persistApi.hasHydrated()) {
      setHydrated(true);
    }
    return persistApi.onFinishHydration(() => {
      setHydrated(true);
    });
  }, []);

  return hydrated;
}
