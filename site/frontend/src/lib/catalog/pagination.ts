import type { CatalogViewMode } from "./catalog-view-mode";

/** Сетка: все товары на одной «странице», прокрутка внутри зоны. Альбом/список — постранично. */
export const CATALOG_GRID_FETCH_LIMIT = 200;

/** Альбом: три карточки на «страницу» (горизонтальная лента на узком экране). */
export const CATALOG_ALBUM_PAGE_SIZE = 3;

export function catalogPageSize(viewMode: CatalogViewMode): number {
  switch (viewMode) {
    case "grid":
      return CATALOG_GRID_FETCH_LIMIT;
    case "album":
      return CATALOG_ALBUM_PAGE_SIZE;
    case "list":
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
