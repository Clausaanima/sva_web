import { LEGACY_ACCESS_COOKIE, SESSION_HINT_COOKIE } from "./cookie-options";

export const SESSION_CHANGED_EVENT = "sva:session-changed";

export function notifySessionChanged(): void {
  if (typeof window === "undefined") {
    return;
  }
  window.dispatchEvent(new Event(SESSION_CHANGED_EVENT));
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") {
    return null;
  }
  const prefix = `${name}=`;
  for (const part of document.cookie.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return null;
}

/** UI-hint: HttpOnly-токен JS не читает; смотрим `sva_session=1`. */
export function hasClientSession(): boolean {
  return readCookie(SESSION_HINT_COOKIE) === "1";
}

/** @deprecated HttpOnly BFF — не вызывать из client. */
export function setSessionCookie(_accessToken: string): void {
  /* no-op: cookies ставит Route Handler */
}

/** Очистка legacy JS-cookie при logout (hint сбрасывается через /api/auth/logout). */
export function clearSessionCookie(): void {
  if (typeof document === "undefined") {
    return;
  }
  document.cookie = `${SESSION_HINT_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
  document.cookie = `${LEGACY_ACCESS_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
}
