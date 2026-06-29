"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { CartEmpty } from "@/components/features/cart/cart-empty";
import { LoadingState } from "@/components/feedback/loading-state";
import { defaultCartHref } from "@/lib/cart/split";
import { useCartStore } from "@/stores/cart";

export function CartIndexRedirect() {
  const router = useRouter();
  const lines = useCartStore((s) => s.lines);

  useEffect(() => {
    if (lines.length > 0) {
      router.replace(defaultCartHref(lines));
    }
  }, [lines, router]);

  if (lines.length === 0) {
    return <CartEmpty />;
  }

  return (
    <LoadingState
      title="Сверяем корзину"
      context="cart"
      className="max-w-none border-0 bg-transparent py-10"
    />
  );
}
