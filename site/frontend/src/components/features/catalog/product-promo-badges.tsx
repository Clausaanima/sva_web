import { Sparkles, Star } from "lucide-react";

import type { CatalogProduct } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

type ProductPromoBadgesProps = {
  product: Pick<CatalogProduct, "is_hit" | "is_new">;
  className?: string;
};

export function ProductPromoBadges({ product, className }: ProductPromoBadgesProps) {
  if (!product.is_hit && !product.is_new) {
    return null;
  }

  return (
    <div
      className={cn("pointer-events-none absolute left-0 top-0 z-10 flex flex-col gap-1 p-2", className)}
      aria-hidden
    >
      {product.is_hit ? (
        <span className="inline-flex items-center gap-1 rounded-md border border-[var(--accent-green)]/80 bg-black/85 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--accent-green)] shadow-sm">
          <Star className="size-3 fill-current" aria-hidden />
          Популярное
        </span>
      ) : null}
      {product.is_new ? (
        <span className="inline-flex items-center gap-1 rounded-md border border-[var(--accent-pink)]/80 bg-black/85 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--accent-pink)] shadow-sm">
          <Sparkles className="size-3" aria-hidden />
          Новинка
        </span>
      ) : null}
    </div>
  );
}
