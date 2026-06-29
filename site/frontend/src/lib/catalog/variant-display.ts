import type { CatalogProduct } from "./types";

/** Как показывать варианты и теги на PLP/PDP — по фактическим характеристикам из API. */
export type CategoryVariantMode = "growth" | "size" | "growth_weight";

type VariantHints = Pick<
  CatalogProduct,
  "available_growths" | "available_sizes" | "available_weights"
>;

export function categoryVariantMode(
  _categoryId: string | null | undefined,
  hints?: VariantHints,
): CategoryVariantMode {
  if (!hints) {
    return "growth";
  }
  const hasGrowth = (hints.available_growths?.length ?? 0) > 0;
  const hasSize = (hints.available_sizes?.length ?? 0) > 0;
  const hasWeight = (hints.available_weights?.length ?? 0) > 0;
  if (hasWeight && hasGrowth) {
    return "growth_weight";
  }
  if (hasSize && !hasGrowth) {
    return "size";
  }
  return "growth";
}

export function variantPickerTitle(mode: CategoryVariantMode): string {
  switch (mode) {
    case "size":
      return "Размер";
    case "growth_weight":
      return "Рост и вес";
    default:
      return "Ростовка";
  }
}
