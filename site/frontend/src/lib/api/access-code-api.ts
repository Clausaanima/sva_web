import { notifySessionChanged } from "@/lib/auth/session";
import { resetSessionCaches } from "@/lib/query/session-cache";

import { ApiError } from "./client";
import { getApiBaseUrl } from "./env";

type ApiErrorBody = {
  message?: string;
  subcode?: string;
  error_code?: string;
};

async function postPublicJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Request-ID": crypto.randomUUID(),
    },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as T & ApiErrorBody;
  if (!res.ok) {
    throw new ApiError(res.status, {
      message: json.message ?? res.statusText,
      subcode: json.subcode,
      error_code: json.error_code,
    });
  }
  return json as T;
}

export async function previewAccessCode(code: string): Promise<{ username: string }> {
  const data = await postPublicJson<{ ok: boolean; username: string }>(
    "/api/v1/auth/access-code/preview",
    { code },
  );
  return { username: data.username };
}

export async function activateAccessCode(
  code: string,
  password: string,
): Promise<void> {
  const res = await fetch("/api/auth/access-code/activate", {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-Request-ID": crypto.randomUUID(),
    },
    body: JSON.stringify({ code, password }),
  });
  const json = (await res.json().catch(() => ({}))) as ApiErrorBody;
  if (!res.ok) {
    throw new ApiError(res.status, json);
  }
  resetSessionCaches();
  notifySessionChanged();
}
