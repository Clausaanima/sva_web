import type { QueryClient } from "@tanstack/react-query";

import { CACHE_MS, cacheOptions } from "@/lib/query/cache-policy";
import { queryKeys } from "@/lib/query/query-keys";

import { fetchHomeBanners } from "./fetch-banners";
import type { HomeBannerList } from "./types";

export async function prefetchHomeBanners(
  queryClient: QueryClient,
): Promise<HomeBannerList> {
  await queryClient.prefetchQuery({
    queryKey: queryKeys.banners.list,
    queryFn: fetchHomeBanners,
    ...cacheOptions(CACHE_MS.SSR_PREFETCH),
  });
  return (
    queryClient.getQueryData<HomeBannerList>(queryKeys.banners.list) ?? {
      items: [],
    }
  );
}
