import { notifySessionChanged } from "@/lib/auth/session";
import { resetSessionCaches } from "@/lib/query/session-cache";

import type { AdminRole } from "@/lib/admin/access";
import { createAuthAwareFetch } from "./auth-fetch";
import { ApiError } from "./client";

export type MeProfile = {
  is_approved?: boolean;
  is_staff?: boolean;
  /** После фазы 12.7; до миграции — отсутствует (= full). */
  admin_role?: AdminRole;
};

export type AuthTokens = { ok: true };

export async function login(
  username: string,
  password: string,
): Promise<AuthTokens> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-Request-ID": crypto.randomUUID(),
    },
    body: JSON.stringify({ username, password }),
  });
  const body = (await res.json().catch(() => ({}))) as {
    message?: string;
    subcode?: string;
  };
  if (!res.ok) {
    throw new ApiError(res.status, body);
  }
  resetSessionCaches();
  notifySessionChanged();
  return { ok: true };
}

export async function refreshSession(): Promise<AuthTokens> {
  const res = await fetch("/api/auth/refresh", {
    method: "POST",
    credentials: "include",
    headers: { "X-Request-ID": crypto.randomUUID() },
  });
  if (!res.ok) {
    throw new ApiError(res.status, await res.json().catch(() => ({})));
  }
  resetSessionCaches();
  notifySessionChanged();
  return { ok: true };
}

/** GET /api/me — профиль без JWT в теле ответа. */
export async function fetchMeProfile(): Promise<MeProfile> {
  const authFetch = createAuthAwareFetch();
  const res = await authFetch("/api/me", {
    credentials: "include",
    headers: { "X-Request-ID": crypto.randomUUID() },
  });
  const body = (await res.json().catch(() => ({}))) as MeProfile & {
    message?: string;
    subcode?: string;
  };
  if (!res.ok) {
    throw new ApiError(res.status, {
      message: body.message ?? res.statusText,
      subcode: body.subcode,
    });
  }
  return body;
}

export async function assertApprovedAccess(): Promise<void> {
  const me = await fetchMeProfile();
  if (me.is_staff) {
    return;
  }
  if (!me.is_approved) {
    await import("./token").then(({ clearAuthTokens }) => clearAuthTokens());
    throw new ApiError(403, {
      subcode: "USER_NOT_APPROVED",
      message: "Доступ к платформе не одобрен",
    });
  }
}

export async function loginAndVerify(
  username: string,
  password: string,
): Promise<AuthTokens> {
  const tokens = await login(username, password);
  await assertApprovedAccess();
  return tokens;
}
