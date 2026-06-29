import { NextRequest, NextResponse } from "next/server";

import { getAccessTokenFromCookies } from "@/lib/auth/server-auth-cookies";
import { getApiBaseUrl } from "@/lib/api/env";

const FORWARD_REQUEST_HEADERS = [
  "content-type",
  "idempotency-key",
  "x-api-version",
] as const;

function buildUpstreamUrl(pathSegments: string[], search: string): string | null {
  const subpath = pathSegments.join("/");
  if (!subpath.startsWith("api/v1/")) {
    return null;
  }
  const base = getApiBaseUrl().replace(/\/$/, "");
  return `${base}/${subpath}${search}`;
}

export async function proxyToBackend(
  request: NextRequest,
  pathSegments: string[],
): Promise<NextResponse> {
  const upstreamUrl = buildUpstreamUrl(pathSegments, request.nextUrl.search);
  if (!upstreamUrl) {
    return NextResponse.json(
      { message: "Forbidden proxy path" },
      { status: 403 },
    );
  }

  const access = await getAccessTokenFromCookies();
  const requestId =
    request.headers.get("x-request-id") ?? crypto.randomUUID();

  const headers = new Headers();
  headers.set("X-Request-ID", requestId);
  if (access) {
    headers.set("Authorization", `Bearer ${access}`);
  }
  for (const name of FORWARD_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) {
      headers.set(name, value);
    }
  }

  const method = request.method.toUpperCase();
  const body =
    method === "GET" || method === "HEAD" ? undefined : await request.arrayBuffer();

  const upstream = await fetch(upstreamUrl, {
    method,
    headers,
    body,
    cache: "no-store",
  });

  const responseHeaders = new Headers();
  const contentType = upstream.headers.get("content-type");
  if (contentType) {
    responseHeaders.set("Content-Type", contentType);
  }
  const upstreamRequestId = upstream.headers.get("x-request-id");
  responseHeaders.set("X-Request-ID", upstreamRequestId ?? requestId);

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}
