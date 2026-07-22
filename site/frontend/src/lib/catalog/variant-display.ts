import type { CatalogProduct, ProductVariant } from "./types";

/** Как показывать варианты и теги на PLP/PDP — по фактическим характеристикам из API. */
export type CategoryVariantMode = "growth" | "size" | "growth_weight";

export const DEFAULT_CHARACTERISTIC_LABEL = "стандарт";

type VariantHints = Pick<
  CatalogProduct,
  "available_growths" | "available_sizes" | "available_weights"
>;

export type VariantLabelSource = {
  characteristic_name?: string | null;
  growth_cm?: number | null;
  size?: string | null;
  weight_g?: number | null;
};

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

/** Подпись SKU на PDP / в пикере: имя из БД или рост/размер, иначе «стандарт». */
export function catalogVariantLabel(
  v: VariantLabelSource,
  mode: CategoryVariantMode,
): string {
  const name = v.characteristic_name?.trim();
  if (name) {
    return name;
  }
  if (mode === "size" && v.size) {
    return v.size;
  }
  if (mode === "growth_weight") {
    const parts: string[] = [];
    if (v.growth_cm != null) {
      parts.push(`${v.growth_cm} см`);
    }
    if (v.weight_g != null) {
      parts.push(`${v.weight_g} г`);
    }
    if (parts.length) {
      return parts.join(" · ");
    }
  }
  if (v.growth_cm != null) {
    return `${v.growth_cm} см`;
  }
  if (v.size) {
    return v.size;
  }
  if (v.weight_g != null) {
    return `${v.weight_g} г`;
  }
  return DEFAULT_CHARACTERISTIC_LABEL;
}

/** Ростовка/характеристика на карточке каталога (PLP). */
export function catalogCardGrowthLabel(
  product: Pick<
    CatalogProduct,
    "available_growths" | "available_sizes" | "available_weights"
  >,
): string {
  const growths = product.available_growths ?? [];
  if (growths.length === 1) {
    return `${growths[0]} см`;
  }
  if (growths.length > 1) {
    const shown = growths.slice(0, 3);
    const tail = growths.length > 3 ? ` +${growths.length - 3}` : "";
    return `${shown.join(" · ")} см${tail}`;
  }
  const sizes = product.available_sizes ?? [];
  if (sizes.length === 1) {
    return sizes[0]!;
  }
  if (sizes.length > 1) {
    const shown = sizes.slice(0, 3);
    const tail = sizes.length > 3 ? ` +${sizes.length - 3}` : "";
    return `${shown.join(" · ")}${tail}`;
  }
  return DEFAULT_CHARACTERISTIC_LABEL;
}

export function resolvePdpStock(
  product: Pick<CatalogProduct, "stock_quantity">,
  variants: ProductVariant[],
  selectedVariant: ProductVariant | null,
): number {
  if (variants.length > 0) {
    return selectedVariant?.stock_quantity ?? 0;
  }
  return product.stock_quantity ?? 0;
}

/** Подпись характеристики для корзины; null если нечего показать. */
export function cartVariantLabel(
  v: VariantLabelSource,
  mode: CategoryVariantMode,
): string | null {
  const rawName = v.characteristic_name?.trim();
  const hasAttrs =
    Boolean(rawName) ||
    v.growth_cm != null ||
    Boolean(v.size?.trim()) ||
    v.weight_g != null;
  if (!hasAttrs) {
    return null;
  }
  const label = catalogVariantLabel(v, mode);
  return label || null;
}

export function formatCartLineTitle(
  productName: string,
  variantLabel?: string | null,
): string {
  const base = productName.trim() || "Товар";
  const label = variantLabel?.trim();
  if (!label) {
    return base;
  }
  if (base.includes(label)) {
    return base;
  }
  return `${base} · ${label}`;
}

/** Нужен ли выбор характеристики при быстром добавлении с PLP. */
export function productNeedsVariantPick(
  product: Pick<
    CatalogProduct,
    "variant_count" | "available_growths" | "available_sizes" | "available_weights"
  >,
): boolean {
  if (product.variant_count != null && product.variant_count > 1) {
    return true;
  }
  const g = product.available_growths?.length ?? 0;
  const s = product.available_sizes?.length ?? 0;
  const w = product.available_weights?.length ?? 0;
  return g > 1 || s > 1 || w > 1;
}

/** Подпись единственной характеристики товара (PLP без пикера). */
export function productCartVariantLabel(
  product: Pick<
    CatalogProduct,
    | "category_id"
    | "characteristic_name"
    | "growth_cm"
    | "size"
    | "weight_g"
    | "available_growths"
    | "available_sizes"
    | "available_weights"
    | "variant_count"
  >,
): string | null {
  const mode = categoryVariantMode(product.category_id, product);
  const direct = cartVariantLabel(
    {
      characteristic_name: product.characteristic_name,
      growth_cm: product.growth_cm,
      size: product.size,
      weight_g: product.weight_g,
    },
    mode,
  );
  if (direct) {
    return direct;
  }
  if (productNeedsVariantPick(product)) {
    return null;
  }
  if (product.available_growths?.length === 1) {
    return cartVariantLabel({ growth_cm: product.available_growths[0] }, mode);
  }
  if (product.available_sizes?.length === 1) {
    return cartVariantLabel({ size: product.available_sizes[0] }, mode);
  }
  if (product.available_weights?.length === 1) {
    return cartVariantLabel({ weight_g: product.available_weights[0] }, mode);
  }
  return null;
}
