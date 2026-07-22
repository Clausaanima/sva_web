import { notifySessionChanged } from "@/lib/auth/session";
import { resetSessionCaches } from "@/lib/query/session-cache";

import { ApiError } from "./client";

type ApiErrorBody = {
  message?: string;
  subcode?: string;
  error_code?: string;
};

async function postPublicJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, {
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

export type AccessCodePreview = {
  ok: boolean;
  username: string;
  full_name: string | null;
  purpose: "first_access" | "password_reset" | "access_code_reissue";
  clients: {
    name: string;
    inn: string | null;
    client_type: string | null;
    is_default: boolean;
  }[];
  expires_at: string | null;
};

export async function previewAccessCode(code: string): Promise<AccessCodePreview> {
  return postPublicJson<AccessCodePreview>("/api/auth/access-code/preview", {
    code,
  });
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
