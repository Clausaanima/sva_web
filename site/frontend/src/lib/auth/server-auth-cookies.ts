import { cookies } from "next/headers";

import {
  ACCESS_COOKIE,
  LEGACY_ACCESS_COOKIE,
  LEGACY_REFRESH_COOKIE,
  REFRESH_COOKIE,
  SESSION_HINT_COOKIE,
  accessCookieOptions,
  refreshCookieOptions,
  sessionHintCookieOptions,
} from "./cookie-options";

export async function setAuthCookies(
  accessToken: string,
  refreshToken: string,
): Promise<void> {
  const store = await cookies();
  store.set(ACCESS_COOKIE, accessToken, accessCookieOptions());
  store.set(REFRESH_COOKIE, refreshToken, refreshCookieOptions());
  store.set(SESSION_HINT_COOKIE, "1", sessionHintCookieOptions());
  store.delete(LEGACY_ACCESS_COOKIE);
  store.delete(LEGACY_REFRESH_COOKIE);
}

export async function clearAuthCookies(): Promise<void> {
  const store = await cookies();
  store.delete(ACCESS_COOKIE);
  store.delete(REFRESH_COOKIE);
  store.delete(SESSION_HINT_COOKIE);
  store.delete(LEGACY_ACCESS_COOKIE);
  store.delete(LEGACY_REFRESH_COOKIE);
}

export async function getAccessTokenFromCookies(): Promise<string | null> {
  const store = await cookies();
  return store.get(ACCESS_COOKIE)?.value ?? null;
}

export async function getRefreshTokenFromCookies(): Promise<string | null> {
  const store = await cookies();
  return store.get(REFRESH_COOKIE)?.value ?? null;
}

export async function hasRefreshTokenCookie(): Promise<boolean> {
  return Boolean(await getRefreshTokenFromCookies());
}
