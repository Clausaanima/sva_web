import createClient, { type Middleware } from "openapi-fetch";

import type { paths } from "./generated/schema";
import { createAuthAwareFetch } from "./auth-fetch";
import { getApiBaseUrl, getBrowserApiBaseUrl } from "./env";
import { MAINTENANCE_PATH } from "@/lib/feedback/maintenance";
import { clearAuthTokens } from "./token";

export type ApiClient = ReturnType<typeof createApiClient>;

export type ApiErrorBody = {
  request_id?: string;
  error_code?: string;
  subcode?: string;
  message?: string;
  recovery_hint?: string;
  details?: Record<string, unknown>;
};

export class ApiError extends Error {
  readonly status: number;
  readonly body: ApiErrorBody;

  constructor(status: number, body: ApiErrorBody) {
    super(body.message ?? `Ошибка сервера (${status})`);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

function resolveBaseUrl(explicit?: string): string {
  if (explicit) {
    return explicit;
  }
  if (typeof window === "undefined") {
    return getApiBaseUrl();
  }
  return getBrowserApiBaseUrl();
}

function browserFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  return createAuthAwareFetch()(input, {
    ...init,
    credentials: init?.credentials ?? "include",
  });
}

export function createApiClient(options?: {
  getToken?: () => string | null;
  baseUrl?: string;
}) {
  const client = createClient<paths>({
    baseUrl: resolveBaseUrl(options?.baseUrl),
    fetch: typeof window === "undefined" ? createAuthAwareFetch() : browserFetch,
  });

  const middleware: Middleware = {
    async onRequest({ request }) {
      if (!request.headers.has("X-Request-ID")) {
        request.headers.set("X-Request-ID", crypto.randomUUID());
      }
      const token = options?.getToken?.() ?? null;
      if (token && !request.headers.has("Authorization")) {
        request.headers.set("Authorization", `Bearer ${token}`);
      }
      return request;
    },
    async onResponse({ response }) {
      if (response.status === 503 && typeof window !== "undefined") {
        let maintenance =
          response.headers.get("X-Maintenance-Mode") === "1";
        if (!maintenance) {
          try {
            const body = (await response.clone().json()) as ApiErrorBody;
            maintenance =
              body.subcode === "MAINTENANCE" ||
              body.error_code === "MAINTENANCE";
          } catch {
            /* not JSON */
          }
        }
        if (maintenance && !window.location.pathname.startsWith(MAINTENANCE_PATH)) {
          window.location.assign(MAINTENANCE_PATH);
          return response;
        }
      }
      if (response.status === 401 && typeof window !== "undefined") {
        void clearAuthTokens();
        const path = window.location.pathname;
        const authFlow =
          path.startsWith("/login") ||
          path.startsWith("/auth-required") ||
          path.startsWith("/register") ||
          path.startsWith("/forgot-password");
        if (!authFlow) {
          const params = new URLSearchParams({ from: path });
          if (path.startsWith("/transit")) {
            params.set("reason", "transit");
          } else if (path.startsWith("/cart")) {
            params.set("reason", "cart");
          }
          window.location.assign(`/auth-required?${params.toString()}`);
        }
      }
      if (response.ok) {
        return response;
      }
      let body: ApiErrorBody = { message: response.statusText };
      try {
        body = (await response.clone().json()) as ApiErrorBody;
      } catch {
        /* non-JSON error */
      }
      throw new ApiError(response.status, body);
    },
  };

  client.use(middleware);
  return client;
}

/** Default browser client — BFF proxy + HttpOnly cookies. */
export const apiClient = createApiClient();
