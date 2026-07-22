import { getApiBaseUrl } from "@/lib/api/env";

import type { CatalogScope } from "./catalog-scope";
import {
  type CatalogFiltersApiResponse,
  toFilterOptions,
} from "./fetch-filter-options-shared";
import type { CatalogFilterOptions } from "./filter-options";
import { EMPTY_CATALOG_FILTER_OPTIONS } from "./filter-options";
import {
  emptyCatalogFilters,
  filtersToApiQuery,
  type CatalogFiltersState,
} from "./filters";
import {
  normalizeCatalogList,
  normalizeCatalogProduct,
  type CatalogListResult,
} from "./normalize";
import type { CatalogProduct, ProductVariant } from "./types";

const CATALOG_FETCH_TAG = "catalog";

function requestHeaders(): HeadersInit {
  return { "X-Request-ID": crypto.randomUUID() };
}

function buildCatalogQuery(
  filters: CatalogFiltersState,
  scope: CatalogScope,
  pagination: { page: number; pageSize: number },
): string {
  const offset = (pagination.page - 1) * pagination.pageSize;
  const query = filtersToApiQuery(filters, scope, {
    limit: pagination.pageSize,
    offset,
  });
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    params.set(key, String(value));
  }
  return params.toString();
}

/** Публичные фасеты каталога (SSR / webhook revalidate). */
export async function fetchCatalogFilterOptions(
  scope: CatalogScope,
): Promise<CatalogFilterOptions> {
  const res = await fetch(
    `${getApiBaseUrl()}/api/v1/meta/catalog/filters?scope=${scope}`,
    {
      headers: requestHeaders(),
      next: { tags: [CATALOG_FETCH_TAG], revalidate: 300 },
    },
  );
  if (!res.ok) {
    throw new Error("Не удалось загрузить фильтры каталога");
  }
  const body = (await res.json()) as CatalogFiltersApiResponse;
  if (!Array.isArray(body.categories) || body.categories.length === 0) {
    return EMPTY_CATALOG_FILTER_OPTIONS;
  }
  return toFilterOptions(body);
}

/** Публичный список каталога (SSR page 1). */
export async function fetchCatalogList(
  filters: CatalogFiltersState = emptyCatalogFilters(),
  scope: CatalogScope = "in_stock",
  pagination: { page: number; pageSize: number },
): Promise<CatalogListResult> {
  const qs = buildCatalogQuery(filters, scope, pagination);
  const res = await fetch(`${getApiBaseUrl()}/api/v1/catalog?${qs}`, {
    headers: requestHeaders(),
    next: { tags: [CATALOG_FETCH_TAG], revalidate: 60 },
  });
  if (!res.ok) {
    throw new Error("Не удалось загрузить каталог");
  }
  return normalizeCatalogList(await res.json());
}

export async function fetchCatalogProduct(
  productId: string,
  scope: CatalogScope = "in_stock",
): Promise<CatalogProduct> {
  const res = await fetch(
    `${getApiBaseUrl()}/api/v1/catalog/${productId}?scope=${scope}`,
    {
      headers: requestHeaders(),
      next: { tags: [CATALOG_FETCH_TAG], revalidate: 60 },
    },
  );
  if (res.status === 404) {
    throw new ProductNotFoundError();
  }
  if (!res.ok) {
    throw new Error("Не удалось загрузить карточку товара");
  }
  const data = (await res.json()) as Record<string, unknown>;
  if (!data.id || !data.link_id) {
    throw new Error("Некорректный ответ карточки товара");
  }
  return normalizeCatalogProduct(data);
}

export async function fetchProductVariants(
  productId: string,
  scope: CatalogScope = "in_stock",
): Promise<ProductVariant[]> {
  const res = await fetch(
    `${getApiBaseUrl()}/api/v1/catalog/${productId}/variants?scope=${scope}`,
    {
      headers: requestHeaders(),
      next: { tags: [CATALOG_FETCH_TAG], revalidate: 60 },
    },
  );
  if (res.status === 404) {
    throw new ProductNotFoundError();
  }
  if (!res.ok) {
    throw new Error("Не удалось загрузить ростовки");
  }
  return (await res.json()) as ProductVariant[];
}

export class ProductNotFoundError extends Error {
  constructor() {
    super("Позиция не найдена");
    this.name = "ProductNotFoundError";
  }
}
