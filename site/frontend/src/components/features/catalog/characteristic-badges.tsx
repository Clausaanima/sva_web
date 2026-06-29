import { Ruler, Scale, Shirt } from "lucide-react";

import { categoryVariantMode } from "@/lib/catalog/variant-display";
import type { CatalogProduct } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

type CharacteristicBadgesProps = {
  product: CatalogProduct;
  className?: string;
  size?: "sm" | "md";
};

export function CharacteristicBadges({
  product,
  className,
  size = "sm",
}: CharacteristicBadgesProps) {
  const mode = categoryVariantMode(product.category_id, product);
  const growths = product.available_growths ?? [];
  const sizes = product.available_sizes ?? [];
  const weights = product.available_weights ?? [];

  const items: { key: string; label: string; Icon: typeof Ruler }[] = [];

  if (mode === "size") {
    for (const s of sizes.slice(0, 4)) {
      items.push({ key: `sz-${s}`, label: s, Icon: Shirt });
    }
    if (sizes.length > 4) {
      items.push({ key: "sz-more", label: `+${sizes.length - 4}`, Icon: Shirt });
    }
  } else if (mode === "growth_weight") {
    for (const g of growths.slice(0, 3)) {
      items.push({ key: `g-${g}`, label: `${g} см`, Icon: Ruler });
    }
    for (const w of weights.slice(0, 2)) {
      items.push({ key: `w-${w}`, label: `${w} г`, Icon: Scale });
    }
  } else {
    for (const g of growths.slice(0, 4)) {
      items.push({ key: `g-${g}`, label: `${g} см`, Icon: Ruler });
    }
    if (growths.length > 4) {
      items.push({ key: "g-more", label: `+${growths.length - 4}`, Icon: Ruler });
    }
  }

  if (items.length === 0) {
    return null;
  }

  const text = size === "md" ? "text-[11px]" : "text-[10px]";
  const icon = size === "md" ? "size-3.5" : "size-3";

  return (
    <div
      className={cn("char-badges flex flex-wrap gap-1", className)}
      aria-label="Доступные характеристики"
    >
      {items.map(({ key, label, Icon }) => (
        <span
          key={key}
          className={cn(
            "inline-flex items-center gap-1 rounded-full border border-[var(--accent-green)]/40 bg-black/50 px-1.5 py-0.5 font-medium text-[var(--accent-green)]",
            text,
          )}
        >
          <Icon className={icon} aria-hidden />
          {label}
        </span>
      ))}
    </div>
  );
}
