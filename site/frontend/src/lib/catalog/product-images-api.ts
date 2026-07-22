"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchWithAuth } from "@/lib/api/authenticated-fetch";
import { getApiBaseUrl } from "@/lib/api/env";
import { CACHE_MS, cacheOptions } from "@/lib/query/cache-policy";
import { queryKeys } from "@/lib/query/query-keys";

export type ProductImageDto = {
  image_path: string;
  is_main: boolean;
  sort_order: number;
};

export function useProductImages(productId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.catalog.images(productId),
    enabled: Boolean(productId) && enabled,
    queryFn: async (): Promise<ProductImageDto[]> => {
      const path = `/api/v1/catalog/${productId}/images`;
      const res =
        typeof window === "undefined"
          ? await fetch(`${getApiBaseUrl()}${path}`, {
              headers: { "X-Request-ID": crypto.randomUUID() },
            })
          : await fetchWithAuth(path);
      if (!res.ok) {
        return [];
      }
      return (await res.json()) as ProductImageDto[];
    },
    ...cacheOptions(CACHE_MS.CATALOG_IMAGES),
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
}
