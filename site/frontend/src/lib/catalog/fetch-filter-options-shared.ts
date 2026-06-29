import type { CatalogFilterOptions } from "./filter-options";

export type CatalogFiltersApiResponse = {
  categories: {
    id: string;
    name: string;
    sort_order: number;
    product_count: number;
  }[];
  colors: string[];
  countries: string[];
  attributes_by_category: Record<
    string,
    { growth_cm: number[]; sizes: string[]; weights_g: number[] }
  >;
};

export function toFilterOptions(body: CatalogFiltersApiResponse): CatalogFilterOptions {
  return {
    categories: (body.categories ?? []).map((c) => ({
      id: String(c.id),
      name: c.name,
      sort_order: c.sort_order ?? 0,
      product_count: c.product_count ?? 0,
    })),
    colors: body.colors ?? [],
    countries: body.countries ?? [],
    attributesByCategory: Object.fromEntries(
      Object.entries(body.attributes_by_category ?? {}).map(([id, attrs]) => [
        id.toLowerCase(),
        {
          growth_cm: attrs?.growth_cm ?? [],
          sizes: attrs?.sizes ?? [],
          weights_g: attrs?.weights_g ?? [],
        },
      ]),
    ),
  };
}
