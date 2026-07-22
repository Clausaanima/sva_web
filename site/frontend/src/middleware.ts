import { type NextRequest, NextResponse } from "next/server";

import {
  ACCESS_COOKIE,
  SESSION_HINT_COOKIE,
} from "@/lib/auth/cookie-options";
import { safeReturnPath } from "@/lib/auth/safe-return-path";
import {
  isFullMaintenanceLevel,
  isMaintenanceExemptPath,
  isMaintenanceMode,
  MAINTENANCE_PATH,
  type MaintenanceLevel,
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

async function fetchMaintenanceLevel(): Promise<MaintenanceLevel | "env_full"> {
  if (isMaintenanceMode()) {
    return "env_full";
  }
  const internal = process.env.SVA_API_INTERNAL_URL?.replace(/\/$/, "");
  const base =
    internal ??
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
    "http://127.0.0.1:8000";
  try {
    const res = await fetch(`${base}/api/v1/meta/site/status`, {
      headers: { "X-Request-ID": crypto.randomUUID() },
      next: { revalidate: 10 },
    });
    if (res.ok) {
      const data = (await res.json()) as { maintenance_level?: MaintenanceLevel };
      return data.maintenance_level ?? "off";
    }
  } catch {
    /* fallback off */
  }
  return "off";
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const maintenanceLevel = await fetchMaintenanceLevel();
  const fullMaintenance =
    maintenanceLevel === "env_full" || isFullMaintenanceLevel(maintenanceLevel);

  if (fullMaintenance) {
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
    const from = safeReturnPath(request.nextUrl.searchParams.get("from"), "");
    if (from.startsWith("/admin")) {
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
