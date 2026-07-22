export type CatalogViewMode = "grid" | "list" | "text";

export const CATALOG_VIEW_MODES: {
  id: CatalogViewMode;
  label: string;
}[] = [
  { id: "grid", label: "Сетка" },
  { id: "list", label: "Список" },
  { id: "text", label: "Без фото" },
];
