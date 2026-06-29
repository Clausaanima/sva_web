/** Публичные legal-маршруты (без авторизации). */
export const LEGAL_PUBLIC_PATHS = [
  "/privacy",
  "/cookie",
  "/terms",
  "/offer",
  "/rekvizity",
] as const;

export type LegalDocumentId =
  | "privacy"
  | "cookie"
  | "terms"
  | "offer"
  | "rekvizity";

export const LEGAL_DOCUMENTS: Record<
  LegalDocumentId,
  { path: string; file: string; navLabel: string }
> = {
  privacy: {
    path: "/privacy",
    file: "privacy_policy.md",
    navLabel: "Персональные данные",
  },
  cookie: {
    path: "/cookie",
    file: "cookie_policy.md",
    navLabel: "Cookie",
  },
  terms: {
    path: "/terms",
    file: "terms_of_use.md",
    navLabel: "Соглашение",
  },
  offer: {
    path: "/offer",
    file: "b2b_offer.md",
    navLabel: "Условия B2B",
  },
  rekvizity: {
    path: "/rekvizity",
    file: "company_requisites.md",
    navLabel: "Реквизиты",
  },
};

export function isLegalPublicPath(pathname: string): boolean {
  return LEGAL_PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}
