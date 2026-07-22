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
  linked_user_id: string | null;
};

export type AdminOverview = {
  users_total: number;
  users_pending_activation: number;
  clients_total: number;
  clients_unlinked: number;
  managers_total: number;
  managers_unlinked: number;
};

export type AdminManagerListItem = {
  id: string;
  external_id_1c: string | null;
  full_name: string;
  phone: string | null;
  email: string | null;
  social_link: string | null;
  is_active: boolean;
  user_count: number;
  linked_usernames: string | null;
  linked_user_id: string | null;
};

export type AdminManagerOut = {
  id: string;
  external_id_1c: string | null;
  full_name: string;
  phone: string | null;
  email: string | null;
  social_link: string | null;
  is_active: boolean;
};

export type ManagerSearchItem = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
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
  managers: {
    id: string;
    external_id_1c: string | null;
    full_name: string;
    phone: string | null;
    email: string | null;
    social_link: string | null;
    is_default: boolean;
  }[];
  active_invite: { expires_at: string; purpose: string } | null;
  issued_access_code?: string;
  issued_invite_url?: string;
};

export type IssueAccessCodeResult = {
  access_code: string;
  invite_url: string;
  expires_in_days: number;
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
  limit?: number;
  offset?: number;
}): Promise<AdminUserListItem[]> {
  const qs = new URLSearchParams();
  if (params?.q) qs.set("q", params.q);
  if (params?.pending_activation) qs.set("pending_activation", "true");
  if (params?.limit != null) qs.set("limit", String(params.limit));
  if (params?.offset != null) qs.set("offset", String(params.offset));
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
  limit?: number;
  offset?: number;
}): Promise<AdminClientListItem[]> {
  const qs = new URLSearchParams();
  if (params?.q) qs.set("q", params.q);
  if (params?.unlinked_only) qs.set("unlinked_only", "true");
  if (params?.limit != null) qs.set("limit", String(params.limit));
  if (params?.offset != null) qs.set("offset", String(params.offset));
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

export async function adminIssueCode(
  userId: string,
  purpose: string,
): Promise<IssueAccessCodeResult> {
  return adminFetch(`/api/v1/admin/users/${userId}/access-code`, {
    method: "POST",
    body: JSON.stringify({ purpose }),
  });
}

export async function adminResetPassword(userId: string): Promise<IssueAccessCodeResult> {
  return adminFetch(`/api/v1/admin/users/${userId}/reset-password`, {
    method: "POST",
    body: JSON.stringify({}),
  });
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

export async function adminListManagers(params?: {
  q?: string;
  unlinked_only?: boolean;
  include_inactive?: boolean;
}): Promise<AdminManagerListItem[]> {
  const qs = new URLSearchParams();
  if (params?.q) qs.set("q", params.q);
  if (params?.unlinked_only) qs.set("unlinked_only", "true");
  if (params?.include_inactive) qs.set("include_inactive", "true");
  const q = qs.toString();
  return adminFetch(`/api/v1/admin/managers${q ? `?${q}` : ""}`);
}

export async function adminGetManager(id: string): Promise<AdminManagerOut> {
  return adminFetch(`/api/v1/admin/managers/${id}`);
}

export async function adminCreateManager(body: {
  full_name: string;
  phone?: string;
  email?: string;
  social_link?: string;
  external_id_1c?: string;
  is_active?: boolean;
}): Promise<AdminManagerOut> {
  return adminFetch("/api/v1/admin/managers", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function adminUpdateManager(
  id: string,
  body: {
    full_name?: string;
    phone?: string | null;
    email?: string | null;
    social_link?: string | null;
    external_id_1c?: string | null;
    is_active?: boolean;
  },
): Promise<AdminManagerOut> {
  return adminFetch(`/api/v1/admin/managers/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function adminSearchManagers(q: string = ""): Promise<ManagerSearchItem[]> {
  return adminFetch(
    `/api/v1/admin/managers/search?q=${encodeURIComponent(q)}`,
  );
}

export async function adminLinkManager(
  userId: string,
  body: { manager_id: string; is_default?: boolean },
): Promise<AdminUserDetail> {
  return adminFetch(`/api/v1/admin/users/${userId}/managers`, {
    method: "POST",
    body: JSON.stringify({
      manager_id: body.manager_id,
      is_default: body.is_default ?? true,
    }),
  });
}

export async function adminUnlinkManager(
  userId: string,
  managerId: string,
): Promise<AdminUserDetail> {
  return adminFetch(`/api/v1/admin/users/${userId}/managers/${managerId}`, {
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

export type Admin1cClientsSample = {
  external_id_1c: string;
  name: string;
  inn: string | null;
  client_type: string | null;
};

export type Admin1cClientsPreview = {
  sync_type: string;
  file_name: string;
  clients_total: number;
  errors: string[];
  sample: Admin1cClientsSample[];
};

export type Admin1cClientsImportResult = {
  sync_type: string;
  file_name: string;
  clients_total: number;
  inserted: number;
  updated: number;
  errors: string[];
};

export type Admin1cTransitSample = {
  external_id_1c: string;
  product_external_id_1c: string;
  characteristic_external_id_1c?: string | null;
  expected_arrival_date: string;
  transit_quantity: number;
  product_name?: string | null;
  characteristic_name?: string | null;
};

export type Admin1cTransitSkuReport = {
  matched: number;
  to_create: number;
  unresolved: number;
  messages: string[];
};

export type Admin1cTransitPreview = {
  sync_type: string;
  file_name: string;
  product_transits_total: number;
  errors: string[];
  sample: Admin1cTransitSample[];
  sku_report?: Admin1cTransitSkuReport | null;
};

export type Admin1cTransitImportResult = {
  sync_type: string;
  file_name: string;
  product_transits_total: number;
  inserted: number;
  updated: number;
  skipped: number;
  deactivated: number;
  errors: string[];
  warnings: string[];
};

async function upload1cJson<T>(path: string, file: File): Promise<T> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetchWithAuth(path, { method: "POST", body: form });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, {
      message: json.message ?? res.statusText,
      subcode: json.subcode,
    });
  }
  return json as T;
}

export function preview1cClients(file: File): Promise<Admin1cClientsPreview> {
  return upload1cJson("/api/v1/admin/sync/1c/clients/preview", file);
}

export function import1cClients(file: File): Promise<Admin1cClientsImportResult> {
  return upload1cJson("/api/v1/admin/sync/1c/clients/import", file);
}

export function preview1cTransit(file: File): Promise<Admin1cTransitPreview> {
  return upload1cJson("/api/v1/admin/sync/1c/transit/preview", file);
}

export function import1cTransit(file: File): Promise<Admin1cTransitImportResult> {
  return upload1cJson("/api/v1/admin/sync/1c/transit/import", file);
}
