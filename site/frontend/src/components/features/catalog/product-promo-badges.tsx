import type { CatalogProduct } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

type ProductPromoBadgesProps = {
  product: Pick<CatalogProduct, "is_hit" | "is_new">;
  className?: string;
  variant?: "card" | "default";
};

export function ProductPromoBadges({
  product,
  className,
  variant = "card",
}: ProductPromoBadgesProps) {
  if (!product.is_hit && !product.is_new) {
    return null;
  }

  if (variant === "card") {
    return (
      <div className={cn("cat-badges", className)} aria-hidden>
        {product.is_hit ? <span className="cat-badge">Хит</span> : null}
        {product.is_new ? <span className="cat-badge">Новинка</span> : null}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "pointer-events-none absolute left-0 top-0 z-10 flex flex-col gap-1 p-2",
        className,
      )}
      aria-hidden
    >
      {product.is_hit ? (
        <span className="inline-flex rounded-md border border-white/50 bg-black/85 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
          Популярное
        </span>
      ) : null}
      {product.is_new ? (
        <span className="inline-flex rounded-md border border-white/40 bg-black/85 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white/90">
          Новинка
        </span>
      ) : null}
    </div>
  );
}
