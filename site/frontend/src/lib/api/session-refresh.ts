import { clearAuthTokens } from "./token";

let refreshInFlight: Promise<boolean> | null = null;

async function performRefresh(): Promise<boolean> {
  const res = await fetch("/api/auth/refresh", {
    method: "POST",
    credentials: "include",
    headers: { "X-Request-ID": crypto.randomUUID() },
  });
  if (!res.ok) {
    await clearAuthTokens();
    return false;
  }
  return true;
}

/** Один refresh на все параллельные 401 (single-flight). */
export async function refreshSessionOnce(): Promise<boolean> {
  if (refreshInFlight) {
    return refreshInFlight;
  }
  refreshInFlight = performRefresh().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

export function resetRefreshSessionStateForTests(): void {
  refreshInFlight = null;
}
