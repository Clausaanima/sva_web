import { getApiBaseUrl } from "@/lib/api/env";
import type { SeasonalitySectionId } from "@/lib/seasonality/sections";

import type { SeasonalityPostList } from "./types";

export function seasonalityImageSrc(path: string | null | undefined): string | undefined {
  if (!path?.trim()) return undefined;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  if (path.startsWith("/")) return path;
  return `/${path}`;
}

function normalizeSeasonalityList(data: SeasonalityPostList): SeasonalityPostList {
  return {
    items: (data.items ?? []).map((post) => ({
      ...post,
      section: (post.section ?? "season") as SeasonalitySectionId,
    })),
    supply_schedule: (data.supply_schedule ?? []).map((day) => ({
      date: day.date,
      tags: day.tags ?? [],
    })),
  };
}

export async function fetchSeasonalityPosts(): Promise<SeasonalityPostList> {
  const base = getApiBaseUrl();
  const res = await fetch(`${base}/api/v1/seasonality`, {
    headers: { "X-Request-ID": crypto.randomUUID() },
    cache: "no-store",
  });
  if (!res.ok) {
    return { items: [], supply_schedule: [] };
  }
  const data = (await res.json()) as SeasonalityPostList;
  return normalizeSeasonalityList(data);
}
