import { QueryClient, isServer } from "@tanstack/react-query";

import { CACHE_MS, QUERY_RETRY, cacheOptions } from "./cache-policy";

/** QueryClient для SSR: новый на каждый server request, singleton в браузере. */
export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        ...cacheOptions(CACHE_MS.SSR_PREFETCH),
        retry: QUERY_RETRY.queries,
        // H1-6: не рефетчить при возврате во вкладку — устраняет «мигание» заказов/профиля.
        // Свежесть обеспечивается через invalidateQueries после мутаций и refetchOnMount.
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

export function getQueryClient(): QueryClient {
  if (isServer) {
    return makeQueryClient();
  }
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}
