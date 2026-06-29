"use client";

import { CartTabs } from "@/components/features/cart/cart-tabs";

export function CartLayoutShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-3 py-4 md:px-4">
      <h1
        className="mb-3 text-2xl font-normal sm:text-3xl"
        style={{ fontFamily: "var(--font-accent)" }}
      >
        Корзина
      </h1>
      <CartTabs />
      {children}
    </div>
  );
}
