export {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  SESSION_HINT_COOKIE,
  LEGACY_ACCESS_COOKIE,
  LEGACY_REFRESH_COOKIE,
  ACCESS_MAX_AGE_SEC as SESSION_COOKIE_MAX_AGE_SEC,
} from "./cookie-options";

/** @deprecated Используйте ACCESS_COOKIE (`sva_at`). */
export const ACCESS_TOKEN_KEY = "sva_access_token";

/** @deprecated Используйте REFRESH_COOKIE (`sva_rt`). */
export const REFRESH_TOKEN_KEY = "sva_refresh_token";
