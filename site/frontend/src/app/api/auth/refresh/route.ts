import { NextResponse } from "next/server";

import { getRefreshTokenFromCookies } from "@/lib/auth/server-auth-cookies";
import { refreshAuthCookiesFromServer } from "@/lib/auth/server-session-refresh";
import { rejectCrossOriginMutation } from "@/lib/security/same-origin";

export async function POST(request: Request) {
  const originBlock = rejectCrossOriginMutation(request);
  if (originBlock) {
    return originBlock;
  }

  const refresh = await getRefreshTokenFromCookies();
  if (!refresh) {
    return NextResponse.json({ message: "Session ended" }, { status: 401 });
  }

  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  const access = await refreshAuthCookiesFromServer(requestId);
  if (!access) {
    return NextResponse.json({ message: "Session ended" }, { status: 401 });
  }

  return NextResponse.json({ ok: true });
}
