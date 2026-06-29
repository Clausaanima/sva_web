import type { QueryClient } from "@tanstack/react-query";

import { CACHE_MS, cacheOptions } from "@/lib/query/cache-policy";
import { queryKeys } from "@/lib/query/query-keys";

import { fetchFaqList } from "./fetch-faq";
import type { FaqList } from "./types";

export async function prefetchFaqList(queryClient: QueryClient): Promise<FaqList> {
  await queryClient.prefetchQuery({
    queryKey: queryKeys.faq.list,
    queryFn: fetchFaqList,
    ...cacheOptions(CACHE_MS.SSR_PREFETCH),
  });
  return queryClient.getQueryData<FaqList>(queryKeys.faq.list) ?? { categories: [] };
}
