import type { QueryClient } from "@tanstack/react-query";

import type { CompanyCatalogStats } from "@/lib/home/company-facts";
import { fetchCompanyStats } from "@/lib/home/fetch-company-stats";
import { CACHE_MS, cacheOptions } from "@/lib/query/cache-policy";
import { queryKeys } from "@/lib/query/query-keys";
import { prefetchHomeBanners } from "@/lib/banners/server-prefetch";
import type { HomeBannerList } from "@/lib/banners/types";
import { prefetchFaqList } from "@/lib/faq/server-prefetch";
import type { FaqList } from "@/lib/faq/types";

export async function prefetchCompanyStats(
  queryClient: QueryClient,
): Promise<CompanyCatalogStats> {
  await queryClient.prefetchQuery({
    queryKey: queryKeys.company.stats,
    queryFn: fetchCompanyStats,
    ...cacheOptions(CACHE_MS.SSR_PREFETCH),
  });
  return (
    queryClient.getQueryData<CompanyCatalogStats>(queryKeys.company.stats) ?? {
      products_in_stock: 0,
      products_in_transit: 0,
      categories_count: 0,
      countries_count: 0,
      suppliers_count: 0,
      sku_positions_in_stock: 0,
    }
  );
}

export type HomePrefetch = {
  stats: CompanyCatalogStats;
  faq: FaqList;
  banners: HomeBannerList;
};

export async function prefetchHomePage(queryClient: QueryClient): Promise<HomePrefetch> {
  const [stats, faq, banners] = await Promise.all([
    prefetchCompanyStats(queryClient),
    prefetchFaqList(queryClient),
    prefetchHomeBanners(queryClient),
  ]);
  return { stats, faq, banners };
}
