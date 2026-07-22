"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense, useEffect, useState } from "react";

import { YandexMetrika } from "@/components/analytics/yandex-metrika";
import { MediaCopyNotice } from "@/components/legal/media-copy-notice";
import { CartServerSync } from "@/components/features/cart/cart-server-sync";
import { CACHE_MS, QUERY_RETRY, cacheOptions } from "@/lib/query/cache-policy";
import { bindQueryClient } from "@/lib/query/session-cache";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            ...cacheOptions(CACHE_MS.DEFAULT),
            retry: QUERY_RETRY.queries,
          },
        },
      }),
  );

  useEffect(() => {
    bindQueryClient(queryClient);
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <CartServerSync />
      {children}
      <Suspense fallback={null}>
        <YandexMetrika />
      </Suspense>
      <MediaCopyNotice />
    </QueryClientProvider>
  );
}
