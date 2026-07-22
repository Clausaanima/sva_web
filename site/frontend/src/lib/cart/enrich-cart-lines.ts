import { fetchWithAuth } from "@/lib/api/authenticated-fetch";
import { getApiBaseUrl } from "@/lib/api/env";

import type { ResolvedCartLinePayload } from "./apply-resolved-cart-line";
import { CartEnrichError, cartEnrichErrorMessage } from "./cart-enrich-error";

export type ResolvedCartLine = ResolvedCartLinePayload;

export async function fetchResolvedCartLines(
  linkIds: string[],
): Promise<ResolvedCartLine[]> {
  if (linkIds.length === 0) {
    return [];
  }
  const path = "/api/v1/catalog/resolve-links";
  const init: RequestInit = {
    method: "POST",
    body: JSON.stringify({ link_ids: linkIds }),
  };
  const res =
    typeof window === "undefined"
      ? await fetch(`${getApiBaseUrl()}${path}`, {
          ...init,
          headers: {
            "Content-Type": "application/json",
            "X-Request-ID": crypto.randomUUID(),
          },
        })
      : await fetchWithAuth(path, init);
  if (!res.ok) {
    throw new CartEnrichError(cartEnrichErrorMessage(res.status));
  }
  return (await res.json()) as ResolvedCartLine[];
}
