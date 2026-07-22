import { createAuthAwareFetch } from "./auth-fetch";
import { getBrowserApiBaseUrl } from "./env";

const authFetch = createAuthAwareFetch();

/** fetch через BFF proxy; при 401 — refresh + retry. */
export async function fetchWithAuth(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const base = getBrowserApiBaseUrl();
  const url = path.startsWith("http") ? path : `${base}${path}`;
  const headers: Record<string, string> = {
    "X-Request-ID": crypto.randomUUID(),
    ...(init.headers as Record<string, string> | undefined),
  };
  const isFormDataBody =
    typeof FormData !== "undefined" && init.body instanceof FormData;
  if (init.body && !headers["Content-Type"] && !isFormDataBody) {
    headers["Content-Type"] = "application/json";
  }
  return authFetch(url, {
    ...init,
    credentials: "include",
    headers,
  });
}
