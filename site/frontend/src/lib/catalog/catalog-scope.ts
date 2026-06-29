export type CatalogScope = "in_stock" | "transit";

export const CATALOG_SCOPE_LABELS: Record<CatalogScope, string> = {
  in_stock: "В наличии",
  transit: "В пути",
};
