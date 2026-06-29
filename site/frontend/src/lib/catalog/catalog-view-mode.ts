export type CatalogViewMode = "grid" | "list" | "album";

export const CATALOG_VIEW_MODES: {
  id: CatalogViewMode;
  label: string;
}[] = [
  { id: "grid", label: "Сетка" },
  { id: "list", label: "Список" },
  { id: "album", label: "Альбом" },
];
