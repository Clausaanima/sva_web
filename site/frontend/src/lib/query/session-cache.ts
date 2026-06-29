import type { QueryClient } from "@tanstack/react-query";

import { QUERY_ROOT } from "@/lib/query/query-keys";

let boundClient: QueryClient | null = null;

const SESSION_SCOPED_ROOTS = new Set<string>([
  QUERY_ROOT.me,
  QUERY_ROOT.clients,
  QUERY_ROOT.orders,
]);

export function bindQueryClient(client: QueryClient): void {
  boundClient = client;
}

/** Сброс кэша кабинета после login/logout — иначе виден старый пользователь (demo). */
export function resetSessionCaches(): void {
  if (!boundClient) {
    return;
  }
  boundClient.removeQueries({
    predicate: (q) => {
      const root = q.queryKey[0];
      return typeof root === "string" && SESSION_SCOPED_ROOTS.has(root);
    },
  });
}
