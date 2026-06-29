"use client";



import { useQuery } from "@tanstack/react-query";



import { ApiError } from "@/lib/api/client";

import { fetchWithAuth } from "@/lib/api/authenticated-fetch";

import { CACHE_MS, cacheOptions } from "@/lib/query/cache-policy";

import { queryKeys } from "@/lib/query/query-keys";



export type TopPurchaseProduct = {

  product_name: string;

  variant_label?: string | null;

  total_quantity: number;

  total_rub: number;

  order_count: number;

};



export type PurchaseStats = {

  total_amount_rub: number;

  order_count: number;

  total_packs: number;

  average_order_rub: number;

  orders_last_90_days: number;

  last_order_at?: string | null;

  top_products: TopPurchaseProduct[];

};



export function usePurchaseStats() {

  return useQuery({

    queryKey: queryKeys.me.stats,

    queryFn: async (): Promise<PurchaseStats> => {

      const res = await fetchWithAuth("/api/v1/me/stats");

      if (!res.ok) {

        throw new ApiError(res.status, await res.json().catch(() => ({})));

      }

      return (await res.json()) as PurchaseStats;

    },

    ...cacheOptions(CACHE_MS.ME_STATS),

  });

}



export function packsLabel(count: number): string {

  const n = Math.abs(count) % 100;

  const n1 = n % 10;

  if (n1 === 1 && n !== 11) {

    return "упаковка";

  }

  if (n1 >= 2 && n1 <= 4 && (n < 12 || n > 14)) {

    return "упаковки";

  }

  return "упаковок";

}



export function ordersLabel(count: number): string {

  const n = Math.abs(count) % 100;

  const n1 = n % 10;

  if (n1 === 1 && n !== 11) {

    return "заказ";

  }

  if (n1 >= 2 && n1 <= 4 && (n < 12 || n > 14)) {

    return "заказа";

  }

  return "заказов";

}

