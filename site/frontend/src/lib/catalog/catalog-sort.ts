import type { CatalogProduct } from "./types";

export type CatalogSortKey =
  | "name_asc"
  | "price_asc"
  | "price_desc"
  | "stock_desc";

export const CATALOG_SORT_OPTIONS: { id: CatalogSortKey; label: string }[] = [
  { id: "name_asc", label: "По названию" },
  { id: "price_asc", label: "Цена ↑" },
  { id: "price_desc", label: "Цена ↓" },
  { id: "stock_desc", label: "По количеству" },
];

const SORT_KEYS = new Set<CatalogSortKey>(CATALOG_SORT_OPTIONS.map((o) => o.id));

export function parseCatalogSortKey(raw: string | null): CatalogSortKey {
  if (raw && SORT_KEYS.has(raw as CatalogSortKey)) {
    return raw as CatalogSortKey;
  }
  return "name_asc";
}

/** @deprecated Server sorts via `sort` query param; kept for tests. */
export function sortCatalogProducts(
  items: CatalogProduct[],
  sort: CatalogSortKey,
): CatalogProduct[] {
  const copy = [...items];
  copy.sort((a, b) => {
    switch (sort) {
      case "name_asc":
        return (a.name ?? "").localeCompare(b.name ?? "", "ru");
      case "price_asc":
        return (a.price_rub ?? 0) - (b.price_rub ?? 0);
      case "price_desc":
        return (b.price_rub ?? 0) - (a.price_rub ?? 0);
      case "stock_desc":
        return (b.stock_quantity ?? 0) - (a.stock_quantity ?? 0);
      default:
        return 0;
    }
  });
  return copy;
}
