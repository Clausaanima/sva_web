import type { CatalogProduct } from "./types";

export type CatalogListResult = {
  items: CatalogProduct[];
  total: number;
  limit: number;
  offset: number;
};

export function normalizeCatalogProduct(raw: Record<string, unknown>): CatalogProduct {
  return {
    ...(raw as CatalogProduct),
    image_url:
      typeof raw.image_url === "string" ? raw.image_url : undefined,
  };
}

export function normalizeCatalogList(body: unknown): CatalogListResult {
  if (body && typeof body === "object" && "items" in body) {
    const bag = body as CatalogListResult;
    return {
      ...bag,
      items: (bag.items ?? []).map((item) =>
        normalizeCatalogProduct(item as unknown as Record<string, unknown>),
      ),
    };
  }
  const items = ((body ?? []) as CatalogProduct[]).map((item) =>
    normalizeCatalogProduct(item as unknown as Record<string, unknown>),
  );
  return { items, total: items.length, limit: items.length, offset: 0 };
}
