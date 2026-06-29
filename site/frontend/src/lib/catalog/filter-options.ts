/** Опции фильтров с API GET /catalog/filters (данные из БД). */

export type CategoryFacet = {
  id: string;
  name: string;
  sort_order: number;
  product_count: number;
};

export type CategoryAttributesFacet = {
  growth_cm: number[];
  sizes: string[];
  weights_g: number[];
};

export type CatalogFilterOptions = {
  categories: CategoryFacet[];
  colors: string[];
  countries: string[];
  attributesByCategory: Record<string, CategoryAttributesFacet>;
};

function normCategoryId(categoryId: string): string {
  return categoryId.trim().toLowerCase();
}

export function categoryAttributes(
  options: CatalogFilterOptions | undefined,
  categoryId: string | null,
): CategoryAttributesFacet | null {
  if (!options || !categoryId) {
    return null;
  }
  return options.attributesByCategory[normCategoryId(categoryId)] ?? null;
}

export function hasGrowthOptions(attrs: CategoryAttributesFacet | null): boolean {
  return (attrs?.growth_cm?.length ?? 0) > 0;
}

export function hasSizeOptions(attrs: CategoryAttributesFacet | null): boolean {
  return (attrs?.sizes?.length ?? 0) > 0;
}

export function hasWeightOptions(attrs: CategoryAttributesFacet | null): boolean {
  return (attrs?.weights_g?.length ?? 0) > 0;
}
