import type { CatalogFilterOptions } from "./filter-options";
import type { CatalogProduct } from "./types";

/** Собрать фасеты из списка каталога, если /catalog/facets недоступен (старый backend). */
export function buildFilterOptionsFromCatalogItems(
  items: CatalogProduct[],
): CatalogFilterOptions {
  const categoryMap = new Map<
    string,
    { id: string; name: string; sort_order: number; product_count: number }
  >();
  const colors = new Set<string>();
  const countries = new Set<string>();
  const attributesByCategory: CatalogFilterOptions["attributesByCategory"] = {};

  for (const item of items) {
    const cid = item.category_id?.toString().toLowerCase();
    if (cid) {
      const name =
        item.category_name?.trim() ||
        item.description?.trim() ||
        "Категория";
      const prev = categoryMap.get(cid);
      categoryMap.set(cid, {
        id: cid,
        name: prev?.name && prev.name !== "Категория" ? prev.name : name,
        sort_order: prev?.sort_order ?? 0,
        product_count: (prev?.product_count ?? 0) + 1,
      });
      const attrs = attributesByCategory[cid] ?? {
        growth_cm: [],
        sizes: [],
        weights_g: [],
      };
      for (const g of item.available_growths ?? []) {
        if (!attrs.growth_cm.includes(g)) {
          attrs.growth_cm.push(g);
        }
      }
      for (const s of item.available_sizes ?? []) {
        if (s && !attrs.sizes.includes(s)) {
          attrs.sizes.push(s);
        }
      }
      for (const w of item.available_weights ?? []) {
        if (!attrs.weights_g.includes(w)) {
          attrs.weights_g.push(w);
        }
      }
      attrs.growth_cm.sort((a, b) => a - b);
      attrs.sizes.sort();
      attrs.weights_g.sort((a, b) => a - b);
      attributesByCategory[cid] = attrs;
    }
    if (item.color_name?.trim() && item.color_name !== "—") {
      colors.add(item.color_name);
    }
    if (item.country?.trim() && item.country !== "—") {
      countries.add(item.country);
    }
  }

  const categories = [...categoryMap.values()].sort((a, b) =>
    a.name.localeCompare(b.name, "ru"),
  );

  return {
    categories,
    colors: [...colors].sort((a, b) => a.localeCompare(b, "ru")),
    countries: [...countries].sort((a, b) => a.localeCompare(b, "ru")),
    attributesByCategory,
    arrivalWaves: [],
  };
}
