import { fetchWithAuth } from "./authenticated-fetch";
import { ApiError } from "./client";

export type AdminUserListItem = {
  id: string;
  username: string;
  full_name: string | null;
  email: string | null;
  is_approved: boolean;
  password_set_at: string | null;
  default_client_name: string | null;
  active_code_expires_at: string | null;
  client_count: number;
  clients_summary: string | null;
};

export type AdminClientListItem = {
  id: string;
  external_id_1c: string;
  name: string;
  inn: string | null;
  client_type: string | null;
  user_count: number;
  linked_usernames: string | null;
};

export type AdminOverview = {
  users_total: number;
  users_pending_activation: number;
  clients_total: number;
  clients_unlinked: number;
};

export type ClientSearchItem = {
  id: string;
  external_id_1c: string;
  name: string;
  inn: string | null;
  client_type?: string | null;
};

export type AdminUserDetail = {
  id: string;
  username: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  is_approved: boolean;
  password_set_at: string | null;
  clients: {
    id: string;
    external_id_1c: string;
    name: string;
    inn: string | null;
    is_default: boolean;
    role_in_client: string | null;
  }[];
  active_invite: { expires_at: string; purpose: string } | null;
  issued_access_code?: string;
};

async function adminFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const res = await fetchWithAuth(path, init);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, {
      message: json.message ?? res.statusText,
      subcode: json.subcode,
    });
  }
  return json as T;
}

export async function adminListUsers(params?: {
  q?: string;
  pending_activation?: boolean;
}): Promise<AdminUserListItem[]> {
  const qs = new URLSearchParams();
  if (params?.q) qs.set("q", params.q);
  if (params?.pending_activation) qs.set("pending_activation", "true");
  const q = qs.toString();
  return adminFetch(`/api/v1/admin/users${q ? `?${q}` : ""}`);
}

export async function adminGetUser(id: string): Promise<AdminUserDetail> {
  return adminFetch(`/api/v1/admin/users/${id}`);
}

export async function adminOverview(): Promise<AdminOverview> {
  return adminFetch("/api/v1/admin/overview");
}

export async function adminListClients(params?: {
  q?: string;
  unlinked_only?: boolean;
}): Promise<AdminClientListItem[]> {
  const qs = new URLSearchParams();
  if (params?.q) qs.set("q", params.q);
  if (params?.unlinked_only) qs.set("unlinked_only", "true");
  const q = qs.toString();
  return adminFetch(`/api/v1/admin/clients${q ? `?${q}` : ""}`);
}

export async function adminCreateUser(body: {
  username: string;
  full_name?: string;
  email?: string;
  phone?: string;
  is_approved: boolean;
  client_id?: string;
  client_ids?: string[];
  issue_code?: boolean;
}): Promise<AdminUserDetail> {
  return adminFetch("/api/v1/admin/users", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function adminUpdateUser(
  id: string,
  body: { full_name?: string; email?: string; phone?: string; is_approved?: boolean },
): Promise<AdminUserDetail> {
  return adminFetch(`/api/v1/admin/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function adminIssueCode(userId: string, purpose: string): Promise<string> {
  const data = await adminFetch<{ access_code: string }>(
    `/api/v1/admin/users/${userId}/access-code`,
    { method: "POST", body: JSON.stringify({ purpose }) },
  );
  return data.access_code;
}

export async function adminResetPassword(userId: string): Promise<string> {
  const data = await adminFetch<{ access_code: string }>(
    `/api/v1/admin/users/${userId}/reset-password`,
    { method: "POST", body: JSON.stringify({}) },
  );
  return data.access_code;
}

export async function adminSearchClients(q: string = ""): Promise<ClientSearchItem[]> {
  return adminFetch(
    `/api/v1/admin/clients/search?q=${encodeURIComponent(q)}`,
  );
}

export async function adminLinkClient(
  userId: string,
  body: { client_id: string; is_default?: boolean; role_in_client?: string },
): Promise<AdminUserDetail> {
  return adminFetch(`/api/v1/admin/users/${userId}/clients`, {
    method: "POST",
    body: JSON.stringify({
      is_default: body.is_default ?? true,
      role_in_client: body.role_in_client ?? "buyer",
      client_id: body.client_id,
    }),
  });
}

export async function adminUnlinkClient(
  userId: string,
  clientId: string,
): Promise<AdminUserDetail> {
  return adminFetch(`/api/v1/admin/users/${userId}/clients/${clientId}`, {
    method: "DELETE",
  });
}

export async function adminPreviewMessage(body: {
  template_id: string;
  user_id: string;
  access_code?: string;
}): Promise<string> {
  const data = await adminFetch<{ text: string }>(
    "/api/v1/admin/message-templates/preview",
    { method: "POST", body: JSON.stringify(body) },
  );
  return data.text;
}

export async function adminListTemplates(): Promise<{ id: string; title: string }[]> {
  return adminFetch("/api/v1/admin/message-templates");
}
