/**
 * Единый реестр TTL для TanStack Query.
 * Источник истины: ADR-010, development standards §4.6.
 */

export type CacheTiming = {
  readonly staleTime: number;
  readonly gcTime: number;
};

const MIN = 60_000;

/** Все значения в миллисекундах. */
export const CACHE_MS = {
  /** Providers default — справочники / fallback */
  DEFAULT: { staleTime: 10 * MIN, gcTime: 30 * MIN },

  CATALOG_LIST: { staleTime: 5 * MIN, gcTime: 30 * MIN },
  CATALOG_FILTERS: { staleTime: 10 * MIN, gcTime: 60 * MIN },
  CATALOG_PRODUCT: { staleTime: 10 * MIN, gcTime: 30 * MIN },
  CATALOG_VARIANTS: { staleTime: 10 * MIN, gcTime: 30 * MIN },
  CATALOG_IMAGES: { staleTime: 10 * MIN, gcTime: 30 * MIN },

  FAQ: { staleTime: 10 * MIN, gcTime: 60 * MIN },
  COMPANY_STATS: { staleTime: 30 * MIN, gcTime: 60 * MIN },
  PUBLIC_MANAGERS: { staleTime: 30 * MIN, gcTime: 60 * MIN },

  /** Профиль, клиенты, менеджер — 30–120 с */
  ME: { staleTime: 60_000, gcTime: 10 * MIN },
  CLIENTS: { staleTime: 60_000, gcTime: 10 * MIN },
  ME_MANAGER: { staleTime: 60_000, gcTime: 10 * MIN },
  ME_STATS: { staleTime: 60_000, gcTime: 10 * MIN },

  /** Заказы — 15–60 с */
  ORDERS_LIST: { staleTime: 30_000, gcTime: 10 * MIN },
  ORDER_DETAIL: { staleTime: 30_000, gcTime: 10 * MIN },

  /** SSR prefetch (фаза 11.7) — избежать double fetch после hydration */
  SSR_PREFETCH: { staleTime: 60_000, gcTime: 30 * MIN },
} as const satisfies Record<string, CacheTiming>;

export const QUERY_RETRY = {
  queries: 1,
  mutationCritical: 0,
} as const;

/** Раскрыть staleTime/gcTime в useQuery options */
export function cacheOptions(timing: CacheTiming) {
  return {
    staleTime: timing.staleTime,
    gcTime: timing.gcTime,
  };
}
