import type { QueryClient } from "@tanstack/react-query";

import type { CatalogScope } from "./catalog-scope";
import {
  fetchCatalogFilterOptions,
  fetchCatalogList,
  fetchCatalogProduct,
  fetchProductVariants,
} from "./fetch-catalog";
import { emptyCatalogFilters } from "./filters";
import type { CatalogFilterOptions } from "./filter-options";
import type { CatalogListResult } from "./normalize";
import { CATALOG_GRID_FETCH_LIMIT } from "./pagination";
import type { CatalogProduct, ProductVariant } from "./types";
import { CACHE_MS, cacheOptions } from "@/lib/query/cache-policy";
import { queryKeys } from "@/lib/query/query-keys";

export type CatalogPagePrefetch = {
  filterOptions: CatalogFilterOptions;
  list: CatalogListResult;
};

export async function prefetchCatalogPage(
  queryClient: QueryClient,
  scope: CatalogScope = "in_stock",
): Promise<CatalogPagePrefetch> {
  const filters = emptyCatalogFilters();
  const page = 1;
  const pageSize = CATALOG_GRID_FETCH_LIMIT;

  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: queryKeys.catalog.filters(scope),
      queryFn: () => fetchCatalogFilterOptions(scope),
      ...cacheOptions(CACHE_MS.SSR_PREFETCH),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.catalog.list(filters, scope, page, pageSize),
      queryFn: () => fetchCatalogList(filters, scope, { page, pageSize }),
      ...cacheOptions(CACHE_MS.SSR_PREFETCH),
    }),
  ]);

  return {
    filterOptions:
      queryClient.getQueryData<CatalogFilterOptions>(
        queryKeys.catalog.filters(scope),
      ) ?? {
        categories: [],
        colors: [],
        countries: [],
        attributesByCategory: {},
        arrivalWaves: [],
      },
    list:
      queryClient.getQueryData<CatalogListResult>(
        queryKeys.catalog.list(filters, scope, page, pageSize),
      ) ?? { items: [], total: 0, limit: pageSize, offset: 0 },
  };
}

export type ProductDetailPrefetch = {
  product: CatalogProduct | null;
  variants: ProductVariant[];
};

/** SSR prefetch; для scope=transit без cookie на сервере product будет null — клиент догрузит с BFF. */
export async function prefetchProductDetail(
  queryClient: QueryClient,
  productId: string,
  scope: CatalogScope = "in_stock",
): Promise<ProductDetailPrefetch> {
  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: queryKeys.catalog.product(productId, scope),
      queryFn: () => fetchCatalogProduct(productId, scope),
      ...cacheOptions(CACHE_MS.SSR_PREFETCH),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.catalog.variants(productId, scope),
      queryFn: () => fetchProductVariants(productId, scope),
      ...cacheOptions(CACHE_MS.SSR_PREFETCH),
    }),
  ]);

  return {
    product:
      queryClient.getQueryData<CatalogProduct>(
        queryKeys.catalog.product(productId, scope),
      ) ?? null,
    variants:
      queryClient.getQueryData<ProductVariant[]>(
        queryKeys.catalog.variants(productId, scope),
      ) ?? [],
  };
}
