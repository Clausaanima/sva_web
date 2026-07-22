"use client";

import { useQuery } from "@tanstack/react-query";

import { ApiError } from "@/lib/api/client";
import { apiParams } from "@/lib/api/request-params";
import { useApiClient } from "@/lib/api/use-api-client";
import { formatUserFacingError } from "@/lib/auth";
import { CACHE_MS, QUERY_RETRY, cacheOptions } from "@/lib/query/cache-policy";
import { queryKeys } from "@/lib/query/query-keys";

import type { CatalogScope } from "./catalog-scope";
import { fetchCatalogFilterOptions } from "./fetch-filter-options";
import { filtersToApiQuery, type CatalogFiltersState, catalogFiltersEqual } from "./filters";
import type { CatalogFilterOptions } from "./filter-options";
import {
  normalizeCatalogList,
  normalizeCatalogProduct,
  type CatalogListResult,
} from "./normalize";
import type { CatalogProduct, ProductVariant } from "./types";

export {
  catalogFiltersQueryKey,
  catalogListQueryKey,
  catalogProductQueryKey,
  catalogVariantsQueryKey,
} from "@/lib/query/query-keys";

export type { CatalogListResult };

export function useCatalogFilterOptions(
  scope: CatalogScope,
  initialData?: CatalogFilterOptions,
) {
  const client = useApiClient();
  return useQuery({
    queryKey: queryKeys.catalog.filters(scope),
    queryFn: () => fetchCatalogFilterOptions(client, scope),
    initialData,
    ...cacheOptions(CACHE_MS.CATALOG_FILTERS),
    refetchOnMount: scope === "transit",
    retry: QUERY_RETRY.queries,
  });
}

export function useCatalogProducts(
  filters: CatalogFiltersState,
  scope: CatalogScope = "in_stock",
  pagination?: { page: number; pageSize: number },
  initialData?: CatalogListResult,
) {
  const client = useApiClient();
  const page = pagination?.page ?? 1;
  const pageSize = pagination?.pageSize ?? 50;
  const offset = (page - 1) * pageSize;

  return useQuery({
    queryKey: queryKeys.catalog.list(filters, scope, page, pageSize),
    queryFn: async ({ signal }): Promise<CatalogListResult> => {
      const { data, error, response } = await client.GET("/api/v1/catalog", {
        params: {
          ...apiParams().params,
          query: filtersToApiQuery(filters, scope, {
            limit: pageSize,
            offset,
          }),
        },
        signal,
      });
      if (error || !response.ok) {
        throw error ?? new Error("Не удалось загрузить каталог");
      }
      return normalizeCatalogList(data);
    },
    initialData,
    ...cacheOptions(CACHE_MS.CATALOG_LIST),
    placeholderData: (previousData, previousQuery) => {
      if (!previousData || !previousQuery) {
        return undefined;
      }
      const key = previousQuery.queryKey;
      if (!Array.isArray(key) || key.length < 6) {
        return undefined;
      }
      const prevScope = key[2];
      const prevFilters = key[3] as CatalogFiltersState;
      const prevPage = key[4] as number;
      const prevPageSize = key[5] as number;
      if (
        prevScope === scope &&
        prevPageSize === pageSize &&
        catalogFiltersEqual(prevFilters, filters) &&
        prevPage !== page
      ) {
        return previousData;
      }
      return undefined;
    },
    refetchOnMount: scope === "transit",
  });
}

export function useCatalogProduct(
  productId: string,
  scope: CatalogScope = "in_stock",
  initialData?: CatalogProduct,
) {
  const client = useApiClient();

  return useQuery({
    queryKey: queryKeys.catalog.product(productId, scope),
    queryFn: async (): Promise<CatalogProduct> => {
      const { data, error, response } = await client.GET(
        "/api/v1/catalog/{product_id}",
        {
          params: {
            ...apiParams().params,
            path: { product_id: productId },
            query: { scope },
          },
        },
      );
      if (response.status === 404) {
        throw new ApiError(404, {
          subcode: "PRODUCT_NOT_FOUND",
          message: "Позиция не найдена",
        });
      }
      if (error || !response.ok || !data?.id || !data.link_id) {
        throw error ?? new Error("Не удалось загрузить карточку товара");
      }
      return normalizeCatalogProduct(data as unknown as Record<string, unknown>);
    },
    initialData,
    ...cacheOptions(CACHE_MS.CATALOG_PRODUCT),
    retry: (failureCount, err) => {
      if (err instanceof ApiError && err.status === 404) {
        return false;
      }
      return failureCount < QUERY_RETRY.queries;
    },
  });
}

export function useProductVariants(
  productId: string,
  scope: CatalogScope = "in_stock",
  initialData?: ProductVariant[],
) {
  const client = useApiClient();

  return useQuery({
    queryKey: queryKeys.catalog.variants(productId, scope),
    queryFn: async (): Promise<ProductVariant[]> => {
      const { data, error, response } = await client.GET(
        "/api/v1/catalog/{product_id}/variants",
        {
          params: {
            ...apiParams().params,
            path: { product_id: productId },
            query: { scope },
          },
        },
      );
      if (response.status === 404) {
        throw new ApiError(404, {
          subcode: "PRODUCT_NOT_FOUND",
          message: "Позиция не найдена",
        });
      }
      if (error || !response.ok) {
        throw error ?? new Error("Не удалось загрузить ростовки");
      }
      return (data ?? []) as ProductVariant[];
    },
    initialData,
    ...cacheOptions(CACHE_MS.CATALOG_VARIANTS),
  });
}

export function catalogErrorMessage(error: unknown): string {
  return formatUserFacingError(error);
}

export function isProductNotFound(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.status === 404 || error.body.subcode === "PRODUCT_NOT_FOUND")
  );
}
