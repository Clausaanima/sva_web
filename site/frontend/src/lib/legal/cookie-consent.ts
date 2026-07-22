export const COOKIE_CONSENT_KEY = "sva_cookie_consent_v1";
export const COOKIE_CONSENT_CHANGED_EVENT = "sva:cookie-consent-changed";

export type CookieConsentLevel = "all" | "necessary";

export type CookieConsentRecord = {
  level: CookieConsentLevel;
  at: string;
};

export function readCookieConsent(): CookieConsentRecord | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as CookieConsentRecord;
  } catch {
    return null;
  }
}

export function writeCookieConsent(level: CookieConsentLevel): void {
  const record: CookieConsentRecord = {
    level,
    at: new Date().toISOString(),
  };
  localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(record));
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(COOKIE_CONSENT_CHANGED_EVENT, { detail: { level } }),
    );
  }
}

export function hasCookieConsentChoice(): boolean {
  return readCookieConsent() !== null;
}

export function allowsAnalyticsCookies(): boolean {
  return readCookieConsent()?.level === "all";
}
