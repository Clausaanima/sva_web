"use client";

import { useQuery } from "@tanstack/react-query";

import { getApiBaseUrl } from "@/lib/api/env";
import { CACHE_MS, cacheOptions } from "@/lib/query/cache-policy";
import { queryKeys } from "@/lib/query/query-keys";

export type PublicManagerContact = {
  full_name: string;
  phone?: string | null;
  email?: string | null;
};

export async function fetchPublicManagers(): Promise<PublicManagerContact[]> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/meta/company/managers`, {
    headers: { "X-Request-ID": crypto.randomUUID() },
  });
  if (!res.ok) {
    throw new Error("Managers request failed");
  }
  const body = (await res.json()) as { items?: PublicManagerContact[] };
  return body.items ?? [];
}

export function usePublicManagers() {
  return useQuery({
    queryKey: queryKeys.public.managers,
    queryFn: fetchPublicManagers,
    ...cacheOptions(CACHE_MS.PUBLIC_MANAGERS),
  });
}
