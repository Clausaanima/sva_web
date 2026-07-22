import type { CatalogViewMode } from "./catalog-view-mode";

/** Сетка: все товары на одной «странице», прокрутка внутри зоны. Список / без фото — постранично. */
export const CATALOG_GRID_FETCH_LIMIT = 200;

export function catalogPageSize(viewMode: CatalogViewMode): number {
  switch (viewMode) {
    case "grid":
      return CATALOG_GRID_FETCH_LIMIT;
    case "list":
    case "text":
      return 20;
    default:
      return 8;
  }
}

export function catalogPageCount(total: number, pageSize: number): number {
  if (total <= 0 || pageSize <= 0) {
    return 1;
  }
  return Math.max(1, Math.ceil(total / pageSize));
}
