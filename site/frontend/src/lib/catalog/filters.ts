import type { CatalogScope } from "./catalog-scope";
import type { CatalogSortKey } from "./catalog-sort";
import { parseCatalogSortKey } from "./catalog-sort";
import {
  categoryAttributes,
  hasGrowthOptions,
  hasSizeOptions,
  hasWeightOptions,
  type CatalogFilterOptions,
} from "./filter-options";

export type CatalogFiltersState = {
  /** Поиск по наименованию сорта (параметр API `q`, URL `q`). */
  q: string | null;
  categoryId: string | null;
  colorName: string | null;
  country: string | null;
  priceMin: number | null;
  priceMax: number | null;
  isHit: boolean;
  isNew: boolean;
  growthMin: number | null;
  growthMax: number | null;
  size: string | null;
  weightMin: number | null;
  weightMax: number | null;
  /** «Нужны к дате» — URL `needed`, API `arrival_to` (только transit). */
  neededDate: string | null;
  sort: CatalogSortKey;
};

export const emptyCatalogFilters = (): CatalogFiltersState => ({
  q: null,
  categoryId: null,
  colorName: null,
  country: null,
  priceMin: null,
  priceMax: null,
  isHit: false,
  isNew: false,
  growthMin: null,
  growthMax: null,
  size: null,
  weightMin: null,
  weightMax: null,
  neededDate: null,
  sort: "name_asc",
});

function parseNumber(value: string | null): number | null {
  if (!value?.trim()) {
    return null;
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** YYYY-MM-DD или null. */
export function parseNeededDate(value: string | null | undefined): string | null {
  if (!value?.trim()) {
    return null;
  }
  const raw = value.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return null;
  }
  const [y, m, d] = raw.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    return null;
  }
  return raw;
}

export function parseCatalogFilters(
  params: URLSearchParams,
): CatalogFiltersState {
  const qRaw = params.get("q")?.trim();
  return {
    q: qRaw || null,
    categoryId: params.get("category") || null,
    colorName: params.get("color") || null,
    country: params.get("country") || null,
    priceMin: parseNumber(params.get("price_min")),
    priceMax: parseNumber(params.get("price_max")),
    isHit: params.get("hit") === "1",
    isNew: params.get("new") === "1",
    growthMin: parseNumber(params.get("growth_min")),
    growthMax: parseNumber(params.get("growth_max")),
    size: params.get("size") || null,
    weightMin: parseNumber(params.get("weight_min")),
    weightMax: parseNumber(params.get("weight_max")),
    neededDate: parseNeededDate(params.get("needed")),
    sort: parseCatalogSortKey(params.get("sort")),
  };
}

export function catalogFiltersToSearchParams(
  filters: CatalogFiltersState,
): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q) {
    params.set("q", filters.q);
  }
  if (filters.categoryId) {
    params.set("category", filters.categoryId);
  }
  if (filters.colorName) {
    params.set("color", filters.colorName);
  }
  if (filters.country) {
    params.set("country", filters.country);
  }
  if (filters.priceMin != null) {
    params.set("price_min", String(filters.priceMin));
  }
  if (filters.priceMax != null) {
    params.set("price_max", String(filters.priceMax));
  }
  if (filters.isHit) {
    params.set("hit", "1");
  }
  if (filters.isNew) {
    params.set("new", "1");
  }
  if (filters.growthMin != null) {
    params.set("growth_min", String(filters.growthMin));
  }
  if (filters.growthMax != null) {
    params.set("growth_max", String(filters.growthMax));
  }
  if (filters.size) {
    params.set("size", filters.size);
  }
  if (filters.weightMin != null) {
    params.set("weight_min", String(filters.weightMin));
  }
  if (filters.weightMax != null) {
    params.set("weight_max", String(filters.weightMax));
  }
  if (filters.neededDate) {
    params.set("needed", filters.neededDate);
  }
  if (filters.sort !== "name_asc") {
    params.set("sort", filters.sort);
  }
  return params;
}

export function filtersToApiQuery(
  filters: CatalogFiltersState,
  scope: CatalogScope = "in_stock",
  pagination?: { limit: number; offset: number },
) {
  const query: Record<string, string | number | boolean> = {
    scope,
    limit: pagination?.limit ?? 50,
    offset: pagination?.offset ?? 0,
  };
  if (filters.q) {
    query.q = filters.q;
  }
  if (filters.categoryId) {
    query.category_id = filters.categoryId;
  }
  if (filters.colorName) {
    query.color_name = filters.colorName;
  }
  if (filters.country) {
    query.country = filters.country;
  }
  if (filters.priceMin != null) {
    query.price_min = filters.priceMin;
  }
  if (filters.priceMax != null) {
    query.price_max = filters.priceMax;
  }
  if (filters.isHit) {
    query.is_hit = true;
  }
  if (filters.isNew) {
    query.is_new = true;
  }
  if (filters.growthMin != null) {
    query.growth_cm_min = filters.growthMin;
  }
  if (filters.growthMax != null) {
    query.growth_cm_max = filters.growthMax;
  }
  if (filters.size) {
    query.size = filters.size;
  }
  if (filters.weightMin != null) {
    query.weight_g_min = filters.weightMin;
  }
  if (filters.weightMax != null) {
    query.weight_g_max = filters.weightMax;
  }
  if (scope === "transit" && filters.neededDate) {
    query.arrival_to = filters.neededDate;
  }
  query.sort = filters.sort;
  return query;
}

export function countActiveFilters(
  filters: CatalogFiltersState,
  options?: CatalogFilterOptions,
): number {
  const attrs = categoryAttributes(options, filters.categoryId);
  let n = 0;
  if (filters.q) n += 1;
  if (filters.categoryId) n += 1;
  if (filters.colorName) n += 1;
  if (filters.country) n += 1;
  if (filters.priceMin != null || filters.priceMax != null) n += 1;
  if (filters.isHit) n += 1;
  if (filters.isNew) n += 1;
  if (hasGrowthOptions(attrs) && (filters.growthMin != null || filters.growthMax != null)) {
    n += 1;
  }
  if (hasSizeOptions(attrs) && filters.size) n += 1;
  if (hasWeightOptions(attrs) && (filters.weightMin != null || filters.weightMax != null)) {
    n += 1;
  }
  if (filters.neededDate) n += 1;
  return n;
}

export function catalogFiltersEqual(
  a: CatalogFiltersState,
  b: CatalogFiltersState,
): boolean {
  return (
    a.q === b.q &&
    a.categoryId === b.categoryId &&
    a.colorName === b.colorName &&
    a.country === b.country &&
    a.priceMin === b.priceMin &&
    a.priceMax === b.priceMax &&
    a.isHit === b.isHit &&
    a.isNew === b.isNew &&
    a.growthMin === b.growthMin &&
    a.growthMax === b.growthMax &&
    a.size === b.size &&
    a.weightMin === b.weightMin &&
    a.weightMax === b.weightMax &&
    a.neededDate === b.neededDate &&
    a.sort === b.sort
  );
}
