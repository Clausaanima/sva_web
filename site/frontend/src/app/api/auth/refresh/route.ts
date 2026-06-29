import { NextResponse } from "next/server";

import { getApiBaseUrl } from "@/lib/api/env";
import {
  clearAuthCookies,
  getRefreshTokenFromCookies,
  setAuthCookies,
} from "@/lib/auth/server-auth-cookies";

export async function POST(request: Request) {
  const refresh = await getRefreshTokenFromCookies();
  if (!refresh) {
    await clearAuthCookies();
    return NextResponse.json({ message: "Session ended" }, { status: 401 });
  }

  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  const upstream = await fetch(`${getApiBaseUrl()}/api/v1/auth/refresh`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Request-ID": requestId,
    },
    body: JSON.stringify({ refresh_token: refresh }),
    cache: "no-store",
  });

  const payload = (await upstream.json().catch(() => ({}))) as {
    access_token?: string;
    refresh_token?: string;
    message?: string;
  };

  if (!upstream.ok || !payload.access_token || !payload.refresh_token) {
    await clearAuthCookies();
    return NextResponse.json(payload, { status: upstream.status });
  }

  await setAuthCookies(payload.access_token, payload.refresh_token);
  return NextResponse.json({ ok: true });
}
