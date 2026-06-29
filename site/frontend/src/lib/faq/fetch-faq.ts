import { getApiBaseUrl } from "@/lib/api/env";

import type { FaqList } from "./types";

/** Публичный FAQ — server-safe fetch (SSR prefetch). */
export async function fetchFaqList(): Promise<FaqList> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/faq`, {
    headers: { "X-Request-ID": crypto.randomUUID() },
    next: { revalidate: 3600 },
  });
  if (!res.ok) {
    throw new Error("FAQ request failed");
  }
  return (await res.json()) as FaqList;
}
