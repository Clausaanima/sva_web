import type { CatalogProduct } from "./types";

export type CatalogSortKey = "price_asc" | "price_desc" | "stock_desc";

export const CATALOG_SORT_OPTIONS: { id: CatalogSortKey; label: string }[] = [
  { id: "price_asc", label: "Цена ↑" },
  { id: "price_desc", label: "Цена ↓" },
  { id: "stock_desc", label: "По наличию" },
];

export function sortCatalogProducts(
  items: CatalogProduct[],
  sort: CatalogSortKey,
): CatalogProduct[] {
  const copy = [...items];
  copy.sort((a, b) => {
    switch (sort) {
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
