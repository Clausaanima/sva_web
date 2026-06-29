import { getApiBaseUrl } from "@/lib/api/env";

import type { SeasonalityPostList } from "./types";

export function seasonalityImageSrc(path: string | null | undefined): string | undefined {
  if (!path?.trim()) return undefined;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  if (path.startsWith("/")) return path;
  return `/${path}`;
}

export async function fetchSeasonalityPosts(): Promise<SeasonalityPostList> {
  const base = getApiBaseUrl();
  const res = await fetch(`${base}/api/v1/seasonality`, {
    headers: { "X-Request-ID": crypto.randomUUID() },
    next: { revalidate: 300 },
  });
  if (!res.ok) {
    return { items: [] };
  }
  return (await res.json()) as SeasonalityPostList;
}
