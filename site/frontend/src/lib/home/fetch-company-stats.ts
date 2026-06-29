import { getApiBaseUrl } from "@/lib/api/env";

import type { CompanyCatalogStats } from "./company-facts";

/** Публичные метрики компании — server-safe fetch (SSR prefetch). */
export async function fetchCompanyStats(): Promise<CompanyCatalogStats> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/meta/company/stats`, {
    headers: { "X-Request-ID": crypto.randomUUID() },
    next: { revalidate: 1800 },
  });
  if (!res.ok) {
    throw new Error("Company stats request failed");
  }
  return (await res.json()) as CompanyCatalogStats;
}
