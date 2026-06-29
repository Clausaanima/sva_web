"use client";



import { useQuery } from "@tanstack/react-query";



import { fetchCompanyStats } from "@/lib/home/fetch-company-stats";

import { CACHE_MS, QUERY_RETRY, cacheOptions } from "@/lib/query/cache-policy";

import { queryKeys } from "@/lib/query/query-keys";



import type { CompanyCatalogStats } from "./company-facts";



export function useCompanyCatalogStats(initialData?: CompanyCatalogStats) {

  return useQuery({

    queryKey: queryKeys.company.stats,

    queryFn: fetchCompanyStats,

    initialData,

    ...cacheOptions(CACHE_MS.COMPANY_STATS),

    retry: QUERY_RETRY.queries,

  });

}

