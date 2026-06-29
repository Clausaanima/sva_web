import { type NextRequest, NextResponse } from "next/server";

import {
  ACCESS_COOKIE,
  SESSION_HINT_COOKIE,
} from "@/lib/auth/cookie-options";
import {
  isMaintenanceExemptPath,
  isMaintenanceMode,
  MAINTENANCE_PATH,
} from "@/lib/feedback/maintenance";

const LOGIN_PATH = "/login";

/** Только эти разделы требуют сессии; каталог, главная и FAQ — для гостей. */
const SESSION_REQUIRED_PREFIXES = [
  "/transit",
  "/cart",
  "/checkout",
  "/orders",
  "/profile",
  "/admin",
];

function isSessionRequiredPath(pathname: string): boolean {
  return SESSION_REQUIRED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isMaintenanceMode()) {
    if (!isMaintenanceExemptPath(pathname)) {
      const maintenanceUrl = request.nextUrl.clone();
      maintenanceUrl.pathname = MAINTENANCE_PATH;
      maintenanceUrl.search = "";
      return NextResponse.redirect(maintenanceUrl);
    }
    return NextResponse.next();
  }

  if (pathname === MAINTENANCE_PATH || pathname.startsWith(`${MAINTENANCE_PATH}/`)) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const hasSession = Boolean(
    request.cookies.get(ACCESS_COOKIE)?.value ||
      request.cookies.get(SESSION_HINT_COOKIE)?.value === "1",
  );

  if (pathname.startsWith("/admin") && !hasSession) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = LOGIN_PATH;
    loginUrl.search = "";
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isSessionRequiredPath(pathname) && !hasSession) {
    const gateUrl = request.nextUrl.clone();
    gateUrl.pathname = "/auth-required";
    gateUrl.search = "";
    gateUrl.searchParams.set("from", pathname);
    if (pathname === "/transit" || pathname.startsWith("/transit/")) {
      gateUrl.searchParams.set("reason", "transit");
    } else if (pathname === "/cart" || pathname.startsWith("/cart/")) {
      gateUrl.searchParams.set("reason", "cart");
    } else if (pathname.startsWith("/checkout")) {
      gateUrl.searchParams.set("reason", "checkout");
    } else if (pathname.startsWith("/orders")) {
      gateUrl.searchParams.set("reason", "orders");
    } else if (pathname.startsWith("/profile")) {
      gateUrl.searchParams.set("reason", "profile");
    }
    return NextResponse.redirect(gateUrl);
  }

  const authOnlyPaths = [LOGIN_PATH, "/register", "/forgot-password", "/auth-required"];
  const isAuthFlow =
    authOnlyPaths.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (isAuthFlow && hasSession && pathname === LOGIN_PATH) {
    const from = request.nextUrl.searchParams.get("from");
    if (from && from.startsWith("/admin")) {
      return NextResponse.redirect(new URL(from, request.url));
    }
    if (!request.nextUrl.searchParams.has("from")) {
      return NextResponse.redirect(new URL("/catalog", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)",
  ],
};
