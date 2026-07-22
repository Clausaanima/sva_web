import { NextResponse } from "next/server";

import { getApiBaseUrl } from "@/lib/api/env";
import {
  clearAuthCookies,
  getAccessTokenFromCookies,
} from "@/lib/auth/server-auth-cookies";
import { refreshAuthCookiesFromServer } from "@/lib/auth/server-session-refresh";

async function fetchUpstreamMe(access: string, requestId: string) {
  return fetch(`${getApiBaseUrl()}/api/v1/me`, {
    headers: {
      Authorization: `Bearer ${access}`,
      "X-Request-ID": requestId,
    },
    cache: "no-store",
  });
}

export async function GET(request: Request) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  let access = await getAccessTokenFromCookies();

  if (!access) {
    access = await refreshAuthCookiesFromServer(requestId);
    if (!access) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
  }

  let upstream = await fetchUpstreamMe(access, requestId);
  if (upstream.status === 401) {
    const refreshed = await refreshAuthCookiesFromServer(requestId);
    if (refreshed) {
      upstream = await fetchUpstreamMe(refreshed, requestId);
    }
  }

  if (upstream.status === 401) {
    await clearAuthCookies();
  }

  const payload = await upstream.json().catch(() => ({}));
  return NextResponse.json(payload, { status: upstream.status });
}
