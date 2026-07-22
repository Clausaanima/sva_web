import type { QueryClient } from "@tanstack/react-query";

import { CACHE_MS, cacheOptions } from "@/lib/query/cache-policy";
import { queryKeys } from "@/lib/query/query-keys";

import { fetchSeasonalityPosts } from "./fetch-seasonality";
import type { SeasonalityPostList } from "./types";

export async function prefetchSeasonalityPosts(
  queryClient: QueryClient,
): Promise<SeasonalityPostList> {
  await queryClient.prefetchQuery({
    queryKey: queryKeys.seasonality.list,
    queryFn: fetchSeasonalityPosts,
    ...cacheOptions(CACHE_MS.SSR_PREFETCH),
  });
  return (
    queryClient.getQueryData<SeasonalityPostList>(queryKeys.seasonality.list) ?? {
      items: [],
      supply_schedule: [],
    }
  );
}
