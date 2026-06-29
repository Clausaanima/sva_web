"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { ApiError } from "@/lib/api/client";
import { fetchWithAuth } from "@/lib/api/authenticated-fetch";
import { formatUserFacingError } from "@/lib/auth";
import type { Client, ManagerContact, UserProfile } from "@/lib/orders/api";
import { CACHE_MS, cacheOptions } from "@/lib/query/cache-policy";
import { queryKeys } from "@/lib/query/query-keys";

export type ClientWithMeta = Client & {
  is_default?: boolean;
  client_type?: string | null;
  inn?: string | null;
};

export type UserProfileExtended = UserProfile & {
  username?: string;
  email?: string | null;
  phone?: string | null;
  default_client_id?: string | null;
};

export type UpdateProfileBody = {
  full_name?: string;
  email?: string;
  phone?: string;
};

export function useUpdateMe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: UpdateProfileBody): Promise<UserProfileExtended> => {
      const res = await fetchWithAuth("/api/v1/me", {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as {
          message?: string;
          subcode?: string;
        };
        throw new ApiError(res.status, errBody);
      }
      return (await res.json()) as UserProfileExtended;
    },
    onSuccess: (data) => {
      qc.setQueryData(queryKeys.me.all, data);
    },
  });
}

export function useMyManager(enabled = true) {
  return useQuery({
    queryKey: queryKeys.me.manager,
    enabled,
    queryFn: async (): Promise<ManagerContact> => {
      const res = await fetchWithAuth("/api/v1/me/manager");
      if (!res.ok) {
        throw new ApiError(res.status, await res.json().catch(() => ({})));
      }
      return (await res.json()) as ManagerContact;
    },
    ...cacheOptions(CACHE_MS.ME_MANAGER),
    retry: false,
  });
}

export function useSetDefaultClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (clientId: string) => {
      const res = await fetchWithAuth(`/api/v1/clients/${clientId}/default`, {
        method: "PATCH",
      });
      if (!res.ok) {
        throw new ApiError(res.status, await res.json().catch(() => ({})));
      }
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.me.all });
      void qc.invalidateQueries({ queryKey: queryKeys.clients.list });
    },
  });
}

export function profileErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.body.subcode === "EMAIL_ALREADY_TAKEN") {
    return "Этот адрес почты уже занят. Укажите другой.";
  }
  return formatUserFacingError(error);
}

export function resolveDefaultClientId(
  profile: UserProfileExtended | undefined,
  clients: ClientWithMeta[] | undefined,
): string {
  if (profile?.default_client_id) {
    return profile.default_client_id;
  }
  const marked = clients?.find((c) => c.is_default);
  if (marked?.id) {
    return marked.id;
  }
  return clients?.[0]?.id ?? "";
}
