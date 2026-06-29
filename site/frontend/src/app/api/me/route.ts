import { NextResponse } from "next/server";

import { getApiBaseUrl } from "@/lib/api/env";
import { getAccessTokenFromCookies } from "@/lib/auth/server-auth-cookies";

export async function GET(request: Request) {
  const access = await getAccessTokenFromCookies();
  if (!access) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  const upstream = await fetch(`${getApiBaseUrl()}/api/v1/me`, {
    headers: {
      Authorization: `Bearer ${access}`,
      "X-Request-ID": requestId,
    },
    cache: "no-store",
  });

  const payload = await upstream.json().catch(() => ({}));
  return NextResponse.json(payload, { status: upstream.status });
}
