"use client";

import Link from "next/link";

import { EmptyState } from "@/components/feedback/empty-state";
import { buttonVariants } from "@/components/ui/button";
import {
  cartHref,
  splitCartLines,
  type CartCheckoutScope,
} from "@/lib/cart/split";
import { useCartStore } from "@/stores/cart";

type CartEmptyProps = {
  scope?: CartCheckoutScope;
};

export function CartEmpty({ scope }: CartEmptyProps) {
  const lines = useCartStore((s) => s.lines);
  const { stockLines, transitLines } = splitCartLines(lines);

  if (!scope) {
    return (
      <EmptyState
        title="Корзина пуста"
        description="Добавьте товары из каталога — цены сохранятся как снимок на момент добавления. Склад и «в пути» оформляются отдельно."
        href="/catalog"
        actionLabel="Перейти в каталог"
        className="py-12"
        data-testid="cart-empty-catalog"
      />
    );
  }

  const otherScope: CartCheckoutScope = scope === "in_stock" ? "transit" : "in_stock";
  const otherCount =
    scope === "in_stock" ? transitLines.length : stockLines.length;
  const catalogHref = scope === "in_stock" ? "/catalog" : "/transit";

  return (
    <EmptyState
      title={scope === "in_stock" ? "В наличии пусто" : "В пути пусто"}
      description={
        scope === "in_stock"
          ? "Добавьте позиции со склада из раздела «В наличии»."
          : "Оформите предзаказ из каталога «В пути»."
      }
      action={
        <div className="flex flex-col items-center gap-2 sm:flex-row">
          <Link href={catalogHref} className={buttonVariants()}>
            {scope === "in_stock" ? "В каталог" : "В каталог «В пути»"}
          </Link>
          {otherCount > 0 ? (
            <Link
              href={cartHref(otherScope)}
              className={buttonVariants({ variant: "outline" })}
              data-testid="cart-empty-other-tab"
            >
              {otherScope === "in_stock"
                ? `В наличии (${otherCount})`
                : `В пути (${otherCount})`}
            </Link>
          ) : null}
        </div>
      }
      className="py-8"
      data-testid={scope === "in_stock" ? "cart-empty-stock" : "cart-empty-transit"}
    />
  );
}
