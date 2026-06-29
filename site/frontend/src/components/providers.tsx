"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { ThemeProvider } from "@/components/theme/theme-provider";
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
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ThemeProvider>
  );
}
