import { refreshSessionOnce } from "./session-refresh";

const AUTH_RETRY_HEADER = "X-SVA-Auth-Retry";

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") {
    return input;
  }
  if (input instanceof URL) {
    return input.href;
  }
  return input.url;
}

function shouldAttemptRefresh(url: string): boolean {
  if (url.includes("/api/auth/login")) {
    return false;
  }
  if (url.includes("/api/auth/refresh")) {
    return false;
  }
  if (url.includes("/api/auth/logout")) {
    return false;
  }
  if (url.includes("/api/v1/auth/")) {
    return false;
  }
  return true;
}

/**
 * Обёртка fetch: при 401 один раз обновляет сессию и повторяет запрос.
 */
export function createAuthAwareFetch(
  baseFetch: typeof fetch = fetch,
): typeof fetch {
  return async (input, init) => {
    const headers = new Headers(init?.headers);
    const response = await baseFetch(input, init);

    if (
      typeof window === "undefined" ||
      response.status !== 401 ||
      headers.has(AUTH_RETRY_HEADER) ||
      !shouldAttemptRefresh(requestUrl(input))
    ) {
      return response;
    }

    const refreshed = await refreshSessionOnce();
    if (!refreshed) {
      return response;
    }

    headers.set(AUTH_RETRY_HEADER, "1");
    return baseFetch(input, {
      ...init,
      headers,
      credentials: init?.credentials ?? "include",
    });
  };
}
