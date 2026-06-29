/** FastAPI origin (server-side и публичные guest-запросы). */
export function getApiBaseUrl(): string {
  if (typeof window === "undefined") {
    const internal = process.env.SVA_API_INTERNAL_URL;
    if (internal) {
      return internal.replace(/\/$/, "");
    }
  }
  const url = process.env.NEXT_PUBLIC_API_URL;
  if (!url) {
    return "http://localhost:8000";
  }
  return url.replace(/\/$/, "");
}

/** Same-origin BFF proxy для авторизованных запросов из браузера (ADR-011). */
export function getBrowserApiBaseUrl(): string {
  if (typeof window === "undefined") {
    return getApiBaseUrl();
  }
  return "/api/backend";
}
