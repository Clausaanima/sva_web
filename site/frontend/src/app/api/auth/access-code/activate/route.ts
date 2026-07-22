import { NextResponse } from "next/server";

import { getApiBaseUrl } from "@/lib/api/env";
import { setAuthCookies } from "@/lib/auth/server-auth-cookies";
import { rejectCrossOriginMutation } from "@/lib/security/same-origin";

export async function POST(request: Request) {
  const originBlock = rejectCrossOriginMutation(request);
  if (originBlock) {
    return originBlock;
  }

  const body = (await request.json().catch(() => null)) as {
    code?: string;
    password?: string;
  } | null;

  if (!body?.code || !body?.password) {
    return NextResponse.json({ message: "Неверные данные" }, { status: 400 });
  }

  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  const upstream = await fetch(
    `${getApiBaseUrl()}/api/v1/auth/access-code/activate`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Request-ID": requestId,
      },
      body: JSON.stringify({ code: body.code, password: body.password }),
      cache: "no-store",
    },
  );

  const payload = (await upstream.json().catch(() => ({}))) as {
    access_token?: string;
    refresh_token?: string;
    message?: string;
    subcode?: string;
  };

  if (!upstream.ok || !payload.access_token || !payload.refresh_token) {
    return NextResponse.json(payload, { status: upstream.status });
  }

  await setAuthCookies(payload.access_token, payload.refresh_token);
  return NextResponse.json({ ok: true });
}
