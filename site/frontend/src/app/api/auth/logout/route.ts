import { NextResponse } from "next/server";

import { getApiBaseUrl } from "@/lib/api/env";
import {
  clearAuthCookies,
  getAccessTokenFromCookies,
  getRefreshTokenFromCookies,
} from "@/lib/auth/server-auth-cookies";
import { rejectCrossOriginMutation } from "@/lib/security/same-origin";

export async function POST(request: Request) {
  const originBlock = rejectCrossOriginMutation(request);
  if (originBlock) {
    return originBlock;
  }

  const refresh = await getRefreshTokenFromCookies();
  const access = await getAccessTokenFromCookies();

  if (refresh || access) {
    const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
    try {
      await fetch(`${getApiBaseUrl()}/api/v1/auth/logout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Request-ID": requestId,
        },
        body: JSON.stringify({
          refresh_token: refresh ?? undefined,
          access_token: access ?? undefined,
        }),
        cache: "no-store",
      });
    } catch {
      /* сеть — всё равно чистим cookie */
    }
  }

  await clearAuthCookies();
  return new NextResponse(null, { status: 204 });
}
