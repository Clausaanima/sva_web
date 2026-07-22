import { NextResponse } from "next/server";

import { getApiBaseUrl } from "@/lib/api/env";
import { setAuthCookies } from "@/lib/auth/server-auth-cookies";
import { getClientIp } from "@/lib/security/client-ip";
import {
  checkRateLimit,
  LOGIN_RATE_LIMIT,
  LOGIN_RATE_WINDOW_MS,
} from "@/lib/security/rate-limit";
import { rejectCrossOriginMutation } from "@/lib/security/same-origin";

export async function POST(request: Request) {
  const originBlock = rejectCrossOriginMutation(request);
  if (originBlock) {
    return originBlock;
  }

  const rate = checkRateLimit(
    `login:${getClientIp(request)}`,
    LOGIN_RATE_LIMIT,
    LOGIN_RATE_WINDOW_MS,
  );
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error_code: "RATE_LIMITED",
        subcode: "LOGIN_RATE_LIMIT",
        message: "Слишком много попыток входа. Повторите позже.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      },
    );
  }

  const body = (await request.json().catch(() => null)) as {
    username?: string;
    password?: string;
  } | null;

  if (!body?.username || !body?.password) {
    return NextResponse.json(
      { message: "Введите имя для входа и пароль" },
      { status: 400 },
    );
  }

  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  const upstream = await fetch(`${getApiBaseUrl()}/api/v1/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Request-ID": requestId,
    },
    body: JSON.stringify({
      username: body.username,
      password: body.password,
    }),
    cache: "no-store",
  });

  const payload = (await upstream.json().catch(() => ({}))) as {
    access_token?: string;
    refresh_token?: string;
    message?: string;
    subcode?: string;
    error_code?: string;
  };

  if (!upstream.ok || !payload.access_token || !payload.refresh_token) {
    return NextResponse.json(payload, { status: upstream.status });
  }

  await setAuthCookies(payload.access_token, payload.refresh_token);
  return NextResponse.json({ ok: true });
}
