"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchFaqList } from "@/lib/faq/fetch-faq";
import type { FaqList } from "@/lib/faq/types";
import { CACHE_MS, cacheOptions } from "@/lib/query/cache-policy";
import { queryKeys } from "@/lib/query/query-keys";

export type { FaqCategory, FaqItem, FaqList } from "@/lib/faq/types";

export function useFaqList(initialData?: FaqList) {
  return useQuery({
    queryKey: queryKeys.faq.list,
    queryFn: fetchFaqList,
    initialData,
    ...cacheOptions(CACHE_MS.FAQ),
  });
}
