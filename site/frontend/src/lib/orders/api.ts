"use client";

import { useMutation, useQuery } from "@tanstack/react-query";

import { ApiError, type ApiClient } from "@/lib/api/client";
import { apiParams } from "@/lib/api/request-params";
import { useApiClient } from "@/lib/api/use-api-client";
import { formatUserFacingError } from "@/lib/auth";
import type { components } from "@/lib/api/generated/schema";
import { CACHE_MS, cacheOptions } from "@/lib/query/cache-policy";
import { queryKeys } from "@/lib/query/query-keys";

export type Client = components["schemas"]["Client"];
export type Order = components["schemas"]["Order"] & {
  created_at?: string;
  client_id?: string;
  client_name?: string;
  items?: OrderLine[];
  comment?: string | null;
  status_history?: OrderStatusHistoryEntry[];
  changes?: OrderChangeItem[];
};

export type OrderLine = {
  link_id: string;
  product_name: string;
  variant_label?: string | null;
  quantity: number;
  price_rub: number;
  line_total_rub: number;
  is_preorder?: boolean;
  is_canceled?: boolean;
};

export type OrderStatusHistoryEntry = {
  status?: string;
  old_status?: string | null;
  comment?: string | null;
  created_at?: string;
};

export type OrderChangeItem = {
  type?: string;
  item_name?: string | null;
  old_value?: string | null;
  new_value?: string | null;
  reason?: string | null;
};
export type CreateOrderRequest = components["schemas"]["CreateOrderRequest"];
export type ManagerContact = components["schemas"]["ManagerContact"];
export type UserProfile = components["schemas"]["UserProfile"];

export function useMe(options?: { enabled?: boolean }) {
  const client = useApiClient();
  return useQuery({
    queryKey: queryKeys.me.all,
    enabled: options?.enabled ?? true,
    refetchOnMount: "always",
    queryFn: async (): Promise<UserProfile> => {
      const { data, error, response } = await client.GET("/api/v1/me", {
        ...apiParams(),
      });
      if (error || !response.ok) {
        throw error ?? new Error("Profile request failed");
      }
      return (data ?? {}) as UserProfile;
    },
    ...cacheOptions(CACHE_MS.ME),
  });
}

export function useClients(options?: { enabled?: boolean }) {
  const client = useApiClient();
  return useQuery({
    queryKey: queryKeys.clients.list,
    enabled: options?.enabled ?? true,
    queryFn: async (): Promise<Client[]> => {
      const { data, error, response } = await client.GET("/api/v1/clients", {
        ...apiParams(),
      });
      if (error || !response.ok) {
        throw error ?? new Error("Clients request failed");
      }
      return (data ?? []) as Client[];
    },
    ...cacheOptions(CACHE_MS.CLIENTS),
  });
}

export async function createOrder(
  client: ApiClient,
  body: CreateOrderRequest,
  idempotencyKey: string,
): Promise<Order> {
  const { data, error, response } = await client.POST("/api/v1/orders", {
    params: {
      ...apiParams().params,
      header: {
        ...apiParams().params.header,
        "Idempotency-Key": idempotencyKey,
      },
    },
    body,
  });
  if (error || !response.ok || !data?.id) {
    throw error ?? new ApiError(response.status, { message: response.statusText });
  }
  return data as Order;
}

export function useCreateOrder() {
  const client = useApiClient();
  return useMutation({
    mutationFn: ({
      body,
      idempotencyKey,
    }: {
      body: CreateOrderRequest;
      idempotencyKey: string;
    }) => createOrder(client, body, idempotencyKey),
  });
}

export function useOrderDetail(orderId: string | undefined) {
  const client = useApiClient();
  return useQuery({
    queryKey: queryKeys.orders.detail(orderId),
    queryFn: async (): Promise<Order> => {
      const { data, error, response } = await client.GET(
        "/api/v1/orders/{order_id}",
        {
          ...apiParams(),
          params: {
            ...apiParams().params,
            path: { order_id: orderId! },
          },
        },
      );
      if (error || !response.ok) {
        throw error ?? new Error("Order request failed");
      }
      return (data ?? {}) as Order;
    },
    enabled: Boolean(orderId),
    ...cacheOptions(CACHE_MS.ORDER_DETAIL),
  });
}

export function useOrdersList() {
  const client = useApiClient();
  return useQuery({
    queryKey: queryKeys.orders.list,
    queryFn: async (): Promise<Order[]> => {
      const { data, error, response } = await client.GET("/api/v1/orders", {
        ...apiParams(),
      });
      if (error || !response.ok) {
        throw error ?? new Error("Orders request failed");
      }
      return (data ?? []) as Order[];
    },
    ...cacheOptions(CACHE_MS.ORDERS_LIST),
  });
}

export function orderErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 422) {
    if (error.body.subcode === "VALIDATION_ERROR" || !error.body.message) {
      return "Проверьте дату, адрес и интервал доставки — все обязательные поля должны быть заполнены.";
    }
  }
  return formatUserFacingError(error);
}
