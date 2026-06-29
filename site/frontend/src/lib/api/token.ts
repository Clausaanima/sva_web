import { broadcastLogout } from "@/lib/auth/auth-broadcast";
import { clearSessionCookie, notifySessionChanged } from "@/lib/auth/session";
import { resetSessionCaches } from "@/lib/query/session-cache";

/** HttpOnly BFF: access недоступен из JavaScript. */
export function getAccessToken(): string | null {
  return null;
}

/** HttpOnly BFF: refresh недоступен из JavaScript. */
export function getRefreshToken(): string | null {
  return null;
}

/** После login/refresh Route Handler уже установил cookie. */
export function setAuthTokens(_access: string, _refresh: string): void {
  if (typeof window === "undefined") {
    return;
  }
  resetSessionCaches();
}

export async function clearAuthTokens(): Promise<void> {
  if (typeof window === "undefined") {
    return;
  }
  try {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
      headers: { "X-Request-ID": crypto.randomUUID() },
    });
  } catch {
    clearSessionCookie();
  }
  resetSessionCaches();
  broadcastLogout();
  notifySessionChanged();
}
