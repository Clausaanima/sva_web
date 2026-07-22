"use client";

import { useQuery } from "@tanstack/react-query";

import { CACHE_MS, cacheOptions } from "@/lib/query/cache-policy";
import { queryKeys } from "@/lib/query/query-keys";

import { fetchSeasonalityPosts } from "./fetch-seasonality";
import type { SeasonalityPostList } from "./types";

export function useSeasonalityPosts(initial?: SeasonalityPostList) {
  return useQuery({
    queryKey: queryKeys.seasonality.list,
    queryFn: fetchSeasonalityPosts,
    initialData: initial,
    refetchOnMount: "always",
    ...cacheOptions(CACHE_MS.FAQ),
  });
}
