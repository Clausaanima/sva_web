"use client";

import { useQuery } from "@tanstack/react-query";

import { CACHE_MS, cacheOptions } from "@/lib/query/cache-policy";
import { queryKeys } from "@/lib/query/query-keys";

import type { HomeBannerList } from "@/lib/banners/types";

import { fetchHomeBanners } from "./fetch-banners";

export function useHomeBanners(initialData?: HomeBannerList) {
  return useQuery({
    queryKey: queryKeys.banners.list,
    queryFn: fetchHomeBanners,
    initialData,
    ...cacheOptions(CACHE_MS.PUBLIC_MANAGERS),
  });
}
