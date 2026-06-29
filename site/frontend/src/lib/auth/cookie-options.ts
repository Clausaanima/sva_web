/** HttpOnly BFF cookies (ADR-011). */

export const ACCESS_COOKIE = "sva_at";
export const REFRESH_COOKIE = "sva_rt";
export const SESSION_HINT_COOKIE = "sva_session";

/** Legacy — очищаем при login/logout. */
export const LEGACY_ACCESS_COOKIE = "sva_access_token";
export const LEGACY_REFRESH_COOKIE = "sva_refresh_token";

/** Синхронно с backend jwt_access_expire_minutes / jwt_refresh_expire_days. */
export const ACCESS_MAX_AGE_SEC = 15 * 60;
export const REFRESH_MAX_AGE_SEC = 7 * 24 * 60 * 60;

const secure = process.env.NODE_ENV === "production";

export function accessCookieOptions(maxAge = ACCESS_MAX_AGE_SEC) {
  return {
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export function refreshCookieOptions(maxAge = REFRESH_MAX_AGE_SEC) {
  return {
    httpOnly: true,
    secure,
    sameSite: "strict" as const,
    path: "/api/auth",
    maxAge,
  };
}

export function sessionHintCookieOptions(maxAge = REFRESH_MAX_AGE_SEC) {
  return {
    httpOnly: false,
    secure,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}
